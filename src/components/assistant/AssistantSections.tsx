import type { ReactNode } from "react";

import type { AssistantStructuredResponse } from "@/lib/assistant/types";

type Props = { data: AssistantStructuredResponse };

/** One labelled block of the answer; an empty block says so instead of disappearing. */
function Block({ title, id, children }: { title: string; id: string; children: ReactNode }) {
  return (
    <section className="rb-chat-next" aria-labelledby={id}>
      <h3 id={id} className="rb-chat-next-label">
        {title}
      </h3>
      {children}
    </section>
  );
}

function Items({ items, empty }: { items: string[]; empty: string }) {
  if (items.length === 0) return <p>{empty}</p>;
  return (
    <ul className="rb-chat-section-list">
      {items.map((item, i) => (
        <li key={`${item}-${i}`}>{item}</li>
      ))}
    </ul>
  );
}

/**
 * The fixed answer structure: official records, timeline, open questions,
 * next steps and the records that were checked. Every item comes from the
 * structured response (tool or evidence output), never from free model text.
 */
export function AssistantSections({ data }: Props) {
  const records: string[] = [];
  if (data.linkedIssueReference) records.push(`Linked issue ${data.linkedIssueReference}`);
  for (const wo of data.workOrderReferences) {
    const parts = [`Work order ${wo}`];
    if (data.contractorName) parts.push(data.contractorName);
    if (data.costInr != null) parts.push(`billed ₹${data.costInr.toLocaleString("en-IN")} (amount billed, not a confirmed payment)`);
    records.push(parts.join(" · "));
  }

  const timeline = data.relevantTimelineEvents.map(
    (e) => `${e.timestamp} · ${e.event} (${e.actor})`,
  );

  return (
    <div className="rb-chat-sections">
      <Block title="Official records" id="sec-records-title">
        <Items items={records} empty="No BMC work order is linked in the records checked." />
      </Block>
      <Block title="Timeline" id="sec-timeline-title">
        <Items items={timeline} empty="No dated events in the records checked." />
      </Block>
      <Block title="Unresolved questions" id="sec-open-title">
        <Items items={data.limitations} empty="None recorded for these records." />
      </Block>
      {data.nextAction ? (
        <Block title="Citizen next steps" id="sec-next-title">
          <p>{data.nextAction}</p>
        </Block>
      ) : null}
      <details className="rb-chat-sources">
        <summary>
          Sources examined ({data.evidenceSources.length})
        </summary>
        <Items items={data.evidenceSources} empty="No records were checked for this answer." />
      </details>
    </div>
  );
}
