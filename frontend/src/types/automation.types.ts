export interface CustomField {
  id: string;
  _id?: string;
  workspaceId: string;
  projectId: string | null;
  name: string;
  description: string | null;
  type:
    | 'short_text'
    | 'long_text'
    | 'number'
    | 'date'
    | 'checkbox'
    | 'single_select'
    | 'multi_select'
    | 'user';
  config: {
    options?: string[];
    defaultValue?: any;
    isRequired?: boolean;
    isUnique?: boolean;
    placeholder?: string;
  };
  isActive: boolean;
  createdAt: string;
}

export interface CustomFieldValue {
  fieldId: string;
  name: string;
  type: string;
  value: any;
}

export interface WorkflowTransition {
  id: string;
  name: string;
  fromState: string;
  toState: string;
  requiredRoles: string[];
}

export interface Workflow {
  id: string;
  _id?: string;
  workspaceId: string;
  projectId: string | null;
  title: string;
  description: string | null;
  states: string[];
  transitions: WorkflowTransition[];
  isPublished: boolean;
  createdAt: string;
}

export interface AutomationRule {
  id: string;
  _id?: string;
  workspaceId: string;
  projectId: string | null;
  title: string;
  trigger: 'issue_created' | 'status_changed' | 'comment_added';
  conditions: {
    field: string;
    operator: 'equals' | 'not_equals' | 'contains';
    value: string;
  }[];
  actions: {
    type: 'assign_user' | 'change_status' | 'change_priority' | 'send_email';
    value: string;
  }[];
  isActive: boolean;
  createdAt: string;
}

export interface Webhook {
  id: string;
  _id?: string;
  workspaceId: string;
  url: string;
  secretToken: string;
  events: string[];
  isActive: boolean;
  createdAt: string;
}

export interface WebhookLog {
  id: string;
  webhookId: string;
  event: string;
  responseCode: number | null;
  responseBody: string | null;
  status: 'success' | 'failure';
  createdAt: string;
}

export interface ApiToken {
  id: string;
  _id?: string;
  userId: string;
  name: string;
  scopes: ('read' | 'write' | 'admin')[];
  expiresAt: string | null;
  createdAt: string;
}
