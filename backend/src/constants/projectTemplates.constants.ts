import {
  DEFAULT_PRIORITIES,
  DEFAULT_STATUSES,
  type StatusCategory,
} from '@/constants/project.constants';

export interface ProjectTemplateLabelSeed {
  name: string;
  color: string;
}

export interface ProjectTemplateStatusSeed {
  name: string;
  color: string;
  category: StatusCategory;
  order: number;
}

export interface ProjectTemplatePrioritySeed {
  name: string;
  color: string;
  order: number;
}

export interface ProjectTemplateDefinition {
  key: string;
  name: string;
  description: string;
  icon: string;
  labels: ProjectTemplateLabelSeed[];
  statuses: ProjectTemplateStatusSeed[];
  priorities: ProjectTemplatePrioritySeed[];
}

/**
 * Source of truth for the 9 selectable templates. `seeds/projectTemplate.seed.ts`
 * upserts these into the `ProjectTemplate` collection at boot (by `key`,
 * idempotent) so the frontend fetches them from `GET /api/project-templates`
 * instead of duplicating this list in the bundle. Editing a template here
 * and restarting the server is how you change what gets seeded into new
 * projects — there's no admin UI for template authoring in this phase.
 */
export const PROJECT_TEMPLATES: ProjectTemplateDefinition[] = [
  {
    key: 'blank',
    name: 'Blank Project',
    description: 'Start from scratch with just the default statuses and priorities.',
    icon: 'FileText',
    labels: [],
    statuses: [...DEFAULT_STATUSES],
    priorities: [...DEFAULT_PRIORITIES],
  },
  {
    key: 'software_development',
    name: 'Software Development',
    description: 'Plan and ship features with a standard dev workflow.',
    icon: 'Code2',
    labels: [
      { name: 'Bug', color: '#f87171' },
      { name: 'Feature', color: '#60a5fa' },
      { name: 'Enhancement', color: '#4ade80' },
      { name: 'Tech Debt', color: '#fbbf24' },
      { name: 'Documentation', color: '#a78bfa' },
    ],
    statuses: [
      { name: 'Backlog', color: '#94a3b8', category: 'todo', order: 0 },
      { name: 'Todo', color: '#94a3b8', category: 'todo', order: 1 },
      { name: 'In Progress', color: '#60a5fa', category: 'in_progress', order: 2 },
      { name: 'In Review', color: '#c084fc', category: 'in_progress', order: 3 },
      { name: 'Done', color: '#4ade80', category: 'done', order: 4 },
    ],
    priorities: [...DEFAULT_PRIORITIES],
  },
  {
    key: 'bug_tracking',
    name: 'Bug Tracking',
    description: 'Triage, fix, and verify defects.',
    icon: 'Bug',
    labels: [
      { name: 'Critical Bug', color: '#f87171' },
      { name: 'Regression', color: '#fb923c' },
      { name: 'UI', color: '#60a5fa' },
      { name: 'Backend', color: '#a78bfa' },
      { name: 'Data', color: '#fbbf24' },
    ],
    statuses: [
      { name: 'New', color: '#94a3b8', category: 'todo', order: 0 },
      { name: 'Confirmed', color: '#94a3b8', category: 'todo', order: 1 },
      { name: 'In Progress', color: '#60a5fa', category: 'in_progress', order: 2 },
      { name: 'Fixed', color: '#4ade80', category: 'done', order: 3 },
      { name: 'Verified', color: '#4ade80', category: 'done', order: 4 },
      { name: 'Closed', color: '#4ade80', category: 'done', order: 5 },
    ],
    priorities: [...DEFAULT_PRIORITIES],
  },
  {
    key: 'marketing',
    name: 'Marketing',
    description: 'Coordinate campaigns from idea to publish.',
    icon: 'Megaphone',
    labels: [
      { name: 'Campaign', color: '#60a5fa' },
      { name: 'Content', color: '#4ade80' },
      { name: 'Social', color: '#a78bfa' },
      { name: 'Email', color: '#fbbf24' },
      { name: 'SEO', color: '#fb923c' },
    ],
    statuses: [
      { name: 'Idea', color: '#94a3b8', category: 'todo', order: 0 },
      { name: 'Planning', color: '#94a3b8', category: 'todo', order: 1 },
      { name: 'In Progress', color: '#60a5fa', category: 'in_progress', order: 2 },
      { name: 'Review', color: '#c084fc', category: 'in_progress', order: 3 },
      { name: 'Published', color: '#4ade80', category: 'done', order: 4 },
    ],
    priorities: [...DEFAULT_PRIORITIES],
  },
  {
    key: 'hr',
    name: 'HR',
    description: 'Track hiring pipelines and people operations.',
    icon: 'Users',
    labels: [
      { name: 'Hiring', color: '#60a5fa' },
      { name: 'Onboarding', color: '#4ade80' },
      { name: 'Policy', color: '#a78bfa' },
      { name: 'Benefits', color: '#fbbf24' },
      { name: 'Compliance', color: '#f87171' },
    ],
    statuses: [
      { name: 'Open', color: '#94a3b8', category: 'todo', order: 0 },
      { name: 'Screening', color: '#94a3b8', category: 'todo', order: 1 },
      { name: 'Interviewing', color: '#60a5fa', category: 'in_progress', order: 2 },
      { name: 'Offer', color: '#c084fc', category: 'in_progress', order: 3 },
      { name: 'Closed', color: '#4ade80', category: 'done', order: 4 },
    ],
    priorities: [...DEFAULT_PRIORITIES],
  },
  {
    key: 'product_roadmap',
    name: 'Product Roadmap',
    description: 'Prioritize and sequence what ships next.',
    icon: 'Map',
    labels: [
      { name: 'Now', color: '#f87171' },
      { name: 'Next', color: '#fbbf24' },
      { name: 'Later', color: '#94a3b8' },
      { name: 'Research', color: '#a78bfa' },
    ],
    statuses: [
      { name: 'Idea', color: '#94a3b8', category: 'todo', order: 0 },
      { name: 'Planned', color: '#94a3b8', category: 'todo', order: 1 },
      { name: 'In Progress', color: '#60a5fa', category: 'in_progress', order: 2 },
      { name: 'Shipped', color: '#4ade80', category: 'done', order: 3 },
    ],
    priorities: [...DEFAULT_PRIORITIES],
  },
  {
    key: 'customer_support',
    name: 'Customer Support',
    description: 'Resolve tickets and track support workload.',
    icon: 'Headset',
    labels: [
      { name: 'Bug Report', color: '#f87171' },
      { name: 'Feature Request', color: '#60a5fa' },
      { name: 'Billing', color: '#fbbf24' },
      { name: 'Technical', color: '#a78bfa' },
      { name: 'Urgent', color: '#fb923c' },
    ],
    statuses: [
      { name: 'New', color: '#94a3b8', category: 'todo', order: 0 },
      { name: 'Open', color: '#94a3b8', category: 'todo', order: 1 },
      { name: 'Pending', color: '#60a5fa', category: 'in_progress', order: 2 },
      { name: 'Resolved', color: '#4ade80', category: 'done', order: 3 },
      { name: 'Closed', color: '#4ade80', category: 'done', order: 4 },
    ],
    priorities: [...DEFAULT_PRIORITIES],
  },
  {
    key: 'sales_crm',
    name: 'Sales CRM',
    description: 'Move deals through your pipeline.',
    icon: 'Handshake',
    labels: [
      { name: 'Hot Lead', color: '#f87171' },
      { name: 'Cold Lead', color: '#94a3b8' },
      { name: 'Enterprise', color: '#a78bfa' },
      { name: 'SMB', color: '#60a5fa' },
      { name: 'Renewal', color: '#4ade80' },
    ],
    statuses: [
      { name: 'Lead', color: '#94a3b8', category: 'todo', order: 0 },
      { name: 'Qualified', color: '#94a3b8', category: 'todo', order: 1 },
      { name: 'Proposal', color: '#60a5fa', category: 'in_progress', order: 2 },
      { name: 'Negotiation', color: '#c084fc', category: 'in_progress', order: 3 },
      { name: 'Won', color: '#4ade80', category: 'done', order: 4 },
      { name: 'Lost', color: '#f87171', category: 'blocked', order: 5 },
    ],
    priorities: [...DEFAULT_PRIORITIES],
  },
  {
    key: 'operations',
    name: 'Operations',
    description: 'Track requests, incidents, and recurring processes.',
    icon: 'Settings2',
    labels: [
      { name: 'Maintenance', color: '#60a5fa' },
      { name: 'Incident', color: '#f87171' },
      { name: 'Process', color: '#4ade80' },
      { name: 'Vendor', color: '#a78bfa' },
    ],
    statuses: [
      { name: 'Requested', color: '#94a3b8', category: 'todo', order: 0 },
      { name: 'Scheduled', color: '#94a3b8', category: 'todo', order: 1 },
      { name: 'In Progress', color: '#60a5fa', category: 'in_progress', order: 2 },
      { name: 'Completed', color: '#4ade80', category: 'done', order: 3 },
    ],
    priorities: [...DEFAULT_PRIORITIES],
  },
];
