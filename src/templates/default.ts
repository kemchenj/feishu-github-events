import type { GitHubEventMessage, SummaryItem } from "../github/types.ts";
import type { LarkCardElement, LarkMessage } from "../lark/types.ts";

const EVENT_HEADER_TEMPLATES: Record<string, string> = {
  push: "green",
  delete: "red",
  pull_request: "turquoise",
  pull_request_target: "turquoise",
  issues: "orange",
  issue_comment: "blue",
  release: "purple",
  workflow_run: "indigo",
  deployment_status: "green",
  status: "green",
  check_run: "green",
  check_suite: "green"
};

export function renderTemplate(
  event: GitHubEventMessage,
  { showRepository = true, showRepositoryOwner = false }: {
    showRepository?: boolean;
    showRepositoryOwner?: boolean;
  } = {}
): LarkMessage {
  const repository = showRepositoryOwner
    ? event.repository
    : event.repository.slice(event.repository.lastIndexOf("/") + 1);
  const elements = event.summary?.length ? buildSummaryElements(event.summary) : [];

  if (event.primaryUrl) {
    elements.push({
      tag: "action",
      actions: [
        {
          tag: "button",
          text: {
            tag: "plain_text",
            content: "View Detail"
          },
          url: event.primaryUrl,
          type: "primary"
        }
      ]
    });
  }

  return {
    msg_type: "interactive",
    card: {
      config: {
        wide_screen_mode: true
      },
      header: {
        template: event.headerTemplate || EVENT_HEADER_TEMPLATES[event.name] || "blue",
        title: {
          tag: "plain_text",
          content: showRepository && repository ? `[${repository}] ${event.title}` : event.title
        }
      },
      elements
    }
  };
}

function buildSummaryElements(summary: SummaryItem[]): LarkCardElement[] {
  const items = summary.slice(0, 3);
  const hiddenCount = Math.max(0, summary.length - items.length);
  const fieldItems = items.filter((item) => item.label && item.value);

  if (fieldItems.length === items.length) {
    const group = fieldItems.find((item) => item.group)?.group;
    return [{
      tag: "div",
      text: {
        tag: "lark_md",
        content: formatKeyValueBlock(fieldItems, group, hiddenCount)
      }
    }];
  }

  if (items.length === 1 && hiddenCount === 0) {
    const [item] = items;

    return [{
      tag: "div",
      text: {
        tag: "lark_md",
        content: formatSummaryText(item)
      }
    }];
  }

  return [{
    tag: "div",
    text: {
      tag: "lark_md",
      content: [
        ...items.map((item) => `- ${formatSummaryText(item)}`),
        hiddenCount > 0 ? `- +${hiddenCount} more` : ""
      ].filter(Boolean).join("\n")
    }
  }];
}

function formatKeyValueBlock(items: SummaryItem[], group: string | undefined, hiddenCount: number): string {
  if (!group && items.length === 1 && hiddenCount === 0) {
    const [item] = items;
    return `${item.label}: ${sanitizeMarkdown(item.value)}`;
  }

  return [
    group ? `**${group}:**` : "",
    ...items.map((item) => `- ${item.label}: ${sanitizeMarkdown(item.value)}`),
    hiddenCount > 0 ? `- +${hiddenCount} more` : ""
  ].filter(Boolean).join("\n");
}

function formatSummaryText(item: SummaryItem): string {
  const text = sanitizeMarkdown(item.text);
  if (!item.author) {
    return text;
  }

  return `${formatLink(`@${item.author}`, item.authorUrl)}: ${text}`;
}

function formatLink(text: string, url?: string): string {
  if (!text) {
    return "";
  }

  if (!url) {
    return escapeMarkdown(text);
  }

  return `[${escapeMarkdown(text)}](${url})`;
}

function escapeMarkdown(value: unknown): string {
  return String(value).replace(/\n/g, " ").replace(/\]/g, "\\]");
}

function sanitizeMarkdown(value: unknown): string {
  return String(value || "")
    .replace(/!\[([^\]]*)\]\([^)]+\)/g, "$1")
    .replace(/\[([^\]]+)\]\([^)]+\)/g, "$1");
}
