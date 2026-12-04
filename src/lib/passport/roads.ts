import { getRupee, type Rupee } from "../rupee/index";
import type { RoadExplorerFilter, RoadExplorerStats, RoadListItem } from "./types";

export type { RoadExplorerFilter, RoadExplorerStats, RoadListItem };

const baseSummariesCache = new WeakMap<Rupee, RoadListItem[]>();
const statsCache = new WeakMap<Rupee, RoadExplorerStats>();

function buildBaseRoadSummaries(rupee: Rupee): RoadListItem[] {
  const { ds, flags } = rupee;

  const ordersByRoad = new Map<string, typeof ds.workOrders>();
  for (const o of ds.workOrders) {
    const list = ordersByRoad.get(o.roadId) ?? [];
    list.push(o);
    ordersByRoad.set(o.roadId, list);
  }

  const flagsByRoad = new Map<string, number>();
  for (const f of flags) {
    flagsByRoad.set(f.roadId, (flagsByRoad.get(f.roadId) ?? 0) + 1);
  }

  const openComplaintsByWard = new Map<string, string[]>();
  for (const c of ds.complaints) {
    if (!c.ward || !c.status.toLowerCase().includes("open")) continue;
    const list = openComplaintsByWard.get(c.ward) ?? [];
    list.push(c.locality.toLowerCase());
    openComplaintsByWard.set(c.ward, list);
  }

  const items: RoadListItem[] = ds.roads.map((road) => {
    const orders = ordersByRoad.get(road.id) ?? [];
    const billed = orders.reduce((sum, o) => sum + o.costInr, 0);
    const reopened = orders.filter((o) => o.reopened).length;
    const reopenRate = orders.length > 0 ? reopened / orders.length : 0;
    const flagCount = flagsByRoad.get(road.id) ?? 0;

    const roadNameLower = road.name.toLowerCase();
    const wardOpenLocalities = openComplaintsByWard.get(road.ward) ?? [];
    let openComplaints = 0;
    for (const loc of wardOpenLocalities) {
      if (loc.includes(roadNameLower)) openComplaints++;
    }

    let status: RoadListItem["status"] = "held";
    if (flagCount > 0) status = "flagged";
    else if (reopenRate >= 0.3) status = "high_risk";
    else if (reopenRate > 0 || road.underDlp) status = "under_review";

    return {
      id: road.id,
      name: road.name,
      ward: road.ward,
      roadType: road.roadType,
      surface: road.surface,
      lanes: road.lanes,
      lengthM: road.lengthM,
      underDlp: road.underDlp,
      lastResurfaced: road.lastResurfaced,
      busRoute: road.busRoute,
      totalBilledInr: billed,
      orderCount: orders.length,
      reopenCount: reopened,
      reopenRate,
      flagCount,
      openComplaintCount: openComplaints,
      status,
    };
  });

  items.sort((a, b) => b.totalBilledInr - a.totalBilledInr);
  return items;
}

function getBaseRoadSummaries(): RoadListItem[] {
  const rupee = getRupee();
  const cached = baseSummariesCache.get(rupee);
  if (cached) return cached;
  const computed = buildBaseRoadSummaries(rupee);
  baseSummariesCache.set(rupee, computed);
  return computed;
}

export function listRoadSummaries(filter?: RoadExplorerFilter): RoadListItem[] {
  const base = getBaseRoadSummaries();
  let items: RoadListItem[] = base;
  let filtered = false;

  if (filter?.ward) {
    const w = filter.ward.toUpperCase();
    items = items.filter((item) => item.ward === w);
    filtered = true;
  }

  if (filter?.surface) {
    const surfaceLower = filter.surface.toLowerCase();
    items = items.filter((item) => item.surface.toLowerCase() === surfaceLower);
    filtered = true;
  }

  if (filter?.underDlp !== undefined) {
    items = items.filter((item) => item.underDlp === filter.underDlp);
    filtered = true;
  }

  if (filter?.hasFlags) {
    items = items.filter((item) => item.flagCount > 0);
    filtered = true;
  }

  if (filter?.query) {
    const q = filter.query.toLowerCase().trim();
    if (q) {
      items = items.filter(
        (item) => item.name.toLowerCase().includes(q) || item.id.toLowerCase().includes(q) || item.ward.toLowerCase().includes(q),
      );
      filtered = true;
    }
  }

  const sort = filter?.sortBy ?? "billed_desc";
  if (sort === "billed_desc") {
    return (filtered ? items : base).map((item) => ({ ...item }));
  }

  const sorted = (filtered ? items : base).map((item) => ({ ...item }));
  sorted.sort((a, b) => {
    if (sort === "orders_desc") return b.orderCount - a.orderCount;
    if (sort === "reopen_desc") return b.reopenRate - a.reopenRate;
    return a.name.localeCompare(b.name);
  });

  return sorted;
}

export function computeRoadExplorerStats(items: readonly RoadListItem[]): RoadExplorerStats {
  const totalBilled = items.reduce((sum, i) => sum + i.totalBilledInr, 0);
  const flaggedCount = items.filter((i) => i.flagCount > 0).length;
  const dlpCount = items.filter((i) => i.underDlp).length;
  const avgReopenRate = items.reduce((sum, i) => sum + i.reopenRate, 0) / (items.length || 1);

  return {
    totalRoads: items.length,
    totalBilledInr: totalBilled,
    flaggedRoadsCount: flaggedCount,
    dlpRoadsCount: dlpCount,
    averageReopenRate: avgReopenRate,
  };
}

export function getRoadExplorerStats(): RoadExplorerStats {
  const rupee = getRupee();
  const cached = statsCache.get(rupee);
  if (cached) return cached;
  const stats = computeRoadExplorerStats(getBaseRoadSummaries());
  statsCache.set(rupee, stats);
  return stats;
}
