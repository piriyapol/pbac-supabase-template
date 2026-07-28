export interface PolicyStatement {
  Sid?: string;
  Effect: 'Allow' | 'Deny';
  Action: string | string[];
  Resource: string | string[];
  Condition?: Record<string, any>;
}

export interface PolicyDocument {
  Version: string;
  Statement: PolicyStatement[];
}

export interface RecordAccessFilter {
  column: string;
  value: string;
}

/**
 * Validates a single statement against a requested action and resource.
 * Supports basic wildcard matching (e.g., 'users:*').
 */
export function isMatch(statementValue: string | string[], requestValue: string): boolean {
  const values = Array.isArray(statementValue) ? statementValue : [statementValue];
  
  for (const val of values) {
    if (val === '*') return true;
    
    if (val.endsWith('*')) {
      const prefix = val.slice(0, -1);
      if (requestValue.startsWith(prefix)) return true;
    } else if (val === requestValue) {
      return true;
    }
  }
  return false;
}

/**
 * Checks if a user's policies allow a specific action on a specific resource.
 * Evaluates all statements. Explicit Deny ALWAYS overrides Allow.
 */
export function checkPermissions(
  policies: PolicyDocument[],
  requestedAction: string,
  requestedResource: string,
  context?: Record<string, any>, // E.g., { "request:Department": "HR" }
  allowConditionalWhenNoContext: boolean = true
): boolean {
  let isAllowed = false;

  for (const policy of policies) {
    for (const statement of policy.Statement) {
      const actionMatch = isMatch(statement.Action, requestedAction);
      const resourceMatch = isMatch(statement.Resource, requestedResource);

      let conditionMatch = true;
      if (statement.Condition) {
        if (!context) {
          // If we don't have context but allow preliminary access, we consider it a match.
          // Downstream data filters MUST enforce the condition.
          conditionMatch = allowConditionalWhenNoContext;
        } else {
          for (const [operator, conditions] of Object.entries(statement.Condition)) {
            for (const [key, expectedValue] of Object.entries(conditions as any)) {
              const actualValue = context[key];
              if (operator === 'StringEquals') {
                const expectedArray = Array.isArray(expectedValue) ? expectedValue : [expectedValue];
                
                // Resolve variables like ${request:user.id} from context
                const resolvedExpected = expectedArray.map(v => {
                  if (typeof v === 'string' && v.startsWith('${') && v.endsWith('}')) {
                    const varName = v.slice(2, -1);
                    return context[varName];
                  }
                  return v;
                });
                
                const actualArray = Array.isArray(actualValue) ? actualValue : [actualValue];
                const flatExpected = resolvedExpected.flat();
                
                // Match if any actual value equals any expected value
                if (!actualArray.some(val => flatExpected.includes(val))) {
                  conditionMatch = false;
                }
              }
            }
          }
        }
      }
      if (actionMatch && resourceMatch && conditionMatch) {
        if (statement.Effect === 'Deny') {
          // Explicit Deny overrides everything. Block immediately.
          return false;
        }
        
        if (statement.Effect === 'Allow') {
          // Found an allow. Keep checking for denies, but we know it's tentatively allowed.
          isAllowed = true;
        }
      }
    }
  }

  return isAllowed;
}

export function getMatchingAllowStatements(
  policies: PolicyDocument[],
  requestedAction: string,
  requestedResource: string
): PolicyStatement[] {
  return policies.flatMap((policy) =>
    policy.Statement.filter((statement) =>
      statement.Effect === 'Allow' &&
      isMatch(statement.Action, requestedAction) &&
      isMatch(statement.Resource, requestedResource)
    )
  );
}

export function hasUnconditionalAllow(
  policies: PolicyDocument[],
  requestedAction: string,
  requestedResource: string
): boolean {
  return getMatchingAllowStatements(policies, requestedAction, requestedResource)
    .some((statement) => !statement.Condition);
}

function resolveConditionValue(value: unknown, context: Record<string, any>): unknown {
  if (typeof value === 'string' && value.startsWith('${') && value.endsWith('}')) {
    return context[value.slice(2, -1)];
  }

  return value;
}

export function getRecordAccessFilters(
  policies: PolicyDocument[],
  requestedAction: string,
  requestedResource: string,
  context: Record<string, any>
): RecordAccessFilter[] {
  const filters: RecordAccessFilter[] = [];
  const supportedResourceKeys: Record<string, string> = {
    'resource:owner_id': 'owner_id',
    'resource:created_by': 'created_by',
    'resource:organization_unit_id': 'organization_unit_id',
  };

  for (const statement of getMatchingAllowStatements(policies, requestedAction, requestedResource)) {
    const stringEquals = statement.Condition?.StringEquals;
    if (!stringEquals || typeof stringEquals !== 'object') continue;

    for (const [conditionKey, expectedValue] of Object.entries(stringEquals)) {
      const column = supportedResourceKeys[conditionKey];
      if (!column) continue;

      const values = Array.isArray(expectedValue) ? expectedValue : [expectedValue];
      for (const value of values) {
        const resolved = resolveConditionValue(value, context);
        if (typeof resolved === 'string' && resolved.length > 0) {
          filters.push({ column, value: resolved });
        }
      }
    }
  }

  return filters.filter((filter, index, allFilters) =>
    allFilters.findIndex((candidate) =>
      candidate.column === filter.column && candidate.value === filter.value
    ) === index
  );
}
