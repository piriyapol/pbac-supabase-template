"use client";

import { useMemo, useState, useEffect, useRef } from "react";
import { Button } from "@/components/ui/button";
import { AdminToast, type AdminToastState, ConfirmActionDialog } from "@/components/ui/admin-feedback";
import { PermissionGate } from "@/components/auth/PermissionGate";
import { Loader2, Plus, Edit, Trash2, X, ChevronDown, Check, PlusCircle } from "lucide-react";
import { AVAILABLE_ACTIONS, AVAILABLE_RESOURCES, AVAILABLE_MODULES, AVAILABLE_CONDITION_KEYS, CONDITION_TEMPLATES } from "@/lib/auth/permissions";

interface ConditionItem {
  operator: string;
  key: string;
  value: string;
}

interface Statement {
  Sid?: string;
  Effect: "Allow" | "Deny";
  Action: string[];
  Resource: string[];
  Condition?: ConditionItem[];
}

const COMMON_OPERATORS = [
  "StringEquals", "StringNotEquals", "StringLike", "StringNotLike",
  "NumericEquals", "NumericNotEquals", "NumericLessThan", "NumericGreaterThan",
  "Bool", "IpAddress", "NotIpAddress", "Null"
];

const DEFAULT_POLICY_DOCUMENT = {
  Version: "2024-07-17",
  Statement: [
    {
      Sid: "OwnExampleRecords",
      Effect: "Allow",
      Action: ["example-records:Read", "example-records:Write"],
      Resource: ["arn:pbac-template:example-records:*"],
      Condition: {
        StringEquals: {
          "resource:owner_id": "${request:user.id}"
        }
      }
    }
  ]
};

// --- Custom Multi-Select Dropdown ---
function MultiSelect({ 
  values, 
  onChange, 
  options, 
  placeholder 
}: { 
  values: string[], 
  onChange: (vals: string[]) => void, 
  options: string[],
  placeholder: string 
}) {
  const [isOpen, setIsOpen] = useState(false);
  const dropdownRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    function handleClickOutside(event: MouseEvent) {
      if (dropdownRef.current && !dropdownRef.current.contains(event.target as Node)) {
        setIsOpen(false);
      }
    }
    document.addEventListener("mousedown", handleClickOutside);
    return () => document.removeEventListener("mousedown", handleClickOutside);
  }, []);

  const toggleOption = (opt: string) => {
    if (values.includes(opt)) {
      onChange(values.filter(v => v !== opt));
    } else {
      onChange([...values, opt]);
    }
  };

  return (
    <div className="relative w-full" ref={dropdownRef}>
      <div 
        className="flex items-center justify-between w-full border border-gray-200 rounded-lg px-3 py-2 cursor-pointer bg-white min-h-[40px] focus-within:ring-2 focus-within:ring-[#2F6F6E]/20 focus-within:border-[#2F6F6E]"
        onClick={() => setIsOpen(!isOpen)}
      >
        <div className="flex flex-wrap gap-1.5">
          {values.length === 0 && <span className="text-[#667085] text-[14px]">{placeholder}</span>}
          {values.map(v => (
            <span key={v} className="bg-[#EEF1F6] text-[#1B2438] text-[12px] font-mono px-2 py-0.5 rounded-md flex items-center gap-1 border border-[#E2E5EB]">
              {v}
              <button 
                type="button"
                onClick={(e) => { e.stopPropagation(); toggleOption(v); }}
                className="text-[#667085] hover:text-red-500 focus:outline-none"
              >
                <X size={12} />
              </button>
            </span>
          ))}
        </div>
        <ChevronDown size={14} className="text-[#667085] ml-2 shrink-0" />
      </div>
      
      {isOpen && (
        <div className="absolute z-50 mt-1 w-full max-h-60 overflow-y-auto bg-white border border-[#E2E5EB] rounded-xl shadow-lg py-1">
          {options.map(o => {
            const isSelected = values.includes(o);
            return (
              <div 
                key={o} 
                className="px-3 py-2 text-[13px] hover:bg-[#EEF1F6] cursor-pointer flex items-center justify-between"
                onClick={() => toggleOption(o)}
              >
                <span className={isSelected ? "font-semibold text-[#1B2438]" : "text-[#1B2438]"}>{o}</span>
                {isSelected && <Check size={14} className="text-[#2F6F6E]" />}
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
}

export function PoliciesTab() {
  const [policies, setPolicies] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);
  const [query, setQuery] = useState("");
  const [moduleFilter, setModuleFilter] = useState("all");
  const [conditionFilter, setConditionFilter] = useState("all");
  const [page, setPage] = useState(1);
  const [pageSize, setPageSize] = useState(10);
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [saving, setSaving] = useState(false);
  const [toast, setToast] = useState<AdminToastState>(null);
  const [policyPendingDelete, setPolicyPendingDelete] = useState<any>(null);
  
  const [editingPolicy, setEditingPolicy] = useState<any>(null);
  
  // "simple" | "advanced" mode for the visual builder
  const [builderMode, setBuilderMode] = useState<"simple" | "advanced">("simple");
  // Toggle between JSON text area and Visual Builder
  const [isJsonMode, setIsJsonMode] = useState(false);
  
  const [formData, setFormData] = useState({
    policy_name: "",
    description: "",
    document: JSON.stringify(DEFAULT_POLICY_DOCUMENT, null, 2)
  });

  const [policyVersion, setPolicyVersion] = useState("2024-07-17");
  const [statements, setStatements] = useState<Statement[]>([
    {
      Sid: "OwnExampleRecords",
      Effect: "Allow",
      Action: ["example-records:Read", "example-records:Write"],
      Resource: ["arn:pbac-template:example-records:*"],
      Condition: [{ operator: "StringEquals", key: "resource:owner_id", value: "${request:user.id}" }]
    }
  ]);

  const fetchPolicies = async () => {
    setLoading(true);
    const res = await fetch("/api/policies");
    if (res.ok) {
      setPolicies(await res.json());
    }
    setLoading(false);
  };

  useEffect(() => {
    fetchPolicies();
  }, []);

  const policyFacts = (policy: any) => {
    const statements = policy.document?.Statement || [];
    const actions = statements.flatMap((statement: any) => Array.isArray(statement.Action) ? statement.Action : [statement.Action]);
    const resources = statements.flatMap((statement: any) => Array.isArray(statement.Resource) ? statement.Resource : [statement.Resource]);
    const modules = Array.from(new Set(actions.map((action: string) => action === "*" ? "all" : action.split(":")[0]).filter(Boolean))) as string[];
    const hasWildcard = actions.includes("*") || resources.includes("*");
    const hasConditions = statements.some((statement: any) => Boolean(statement.Condition));

    return { statements, actions, resources, modules, hasWildcard, hasConditions };
  };

  const filteredPolicies = useMemo(() => {
    const normalized = query.toLowerCase();

    return policies.filter((policy) => {
      const facts = policyFacts(policy);
      const searchable = [
        policy.policy_name,
        policy.description,
        ...facts.actions,
        ...facts.resources,
        JSON.stringify(policy.document?.Condition || policy.document || ""),
      ].join(" ").toLowerCase();

      return (
        searchable.includes(normalized) &&
        (moduleFilter === "all" || facts.modules.includes(moduleFilter) || facts.resources.some((resource: string) => resource.includes(`:${moduleFilter}:`))) &&
        (conditionFilter === "all" || (conditionFilter === "conditioned" ? facts.hasConditions : !facts.hasConditions))
      );
    });
  }, [conditionFilter, moduleFilter, policies, query]);

  useEffect(() => {
    setPage(1);
  }, [conditionFilter, moduleFilter, pageSize, query]);

  const parseDocumentToVisual = (doc: any) => {
    if (doc.Version) setPolicyVersion(doc.Version);
    else setPolicyVersion("2024-07-17");

    if (doc.Statement && Array.isArray(doc.Statement)) {
      const normalized = doc.Statement.map((s: any) => {
        const stmt: Statement = {
          Sid: s.Sid || "",
          Effect: s.Effect === "Deny" ? "Deny" : "Allow",
          Action: Array.isArray(s.Action) ? s.Action : [s.Action],
          Resource: Array.isArray(s.Resource) ? s.Resource : [s.Resource],
          Condition: []
        };
        
        if (s.Condition && typeof s.Condition === 'object') {
          Object.keys(s.Condition).forEach(operator => {
             const keyObj = s.Condition[operator];
             if (typeof keyObj === 'object') {
               Object.keys(keyObj).forEach(key => {
                 const val = keyObj[key];
                 const valueStr = Array.isArray(val) ? val.join(", ") : String(val);
                 stmt.Condition!.push({ operator, key, value: valueStr });
               });
             }
          });
        }
        return stmt;
      });
      setStatements(normalized);
      return true;
    }
    return false;
  };

  const compileVisualToDocument = () => {
    return {
      Version: policyVersion,
      Statement: statements.map(stmt => {
        const s: any = { 
          Effect: stmt.Effect, 
          Action: stmt.Action.length > 0 ? stmt.Action : ["*"], 
          Resource: stmt.Resource.length > 0 ? stmt.Resource : ["*"]
        };
        
        if (stmt.Sid && stmt.Sid.trim() !== "") {
          s.Sid = stmt.Sid.trim();
        }
        
        if (stmt.Condition && stmt.Condition.length > 0) {
          s.Condition = {};
          stmt.Condition.forEach(c => {
             if (!c.key.trim()) return;
             const vals = c.value.split(',').map(v => v.trim()).filter(Boolean);
             const valFinal = vals.length > 1 ? vals : (vals[0] || "");
             
             if (!s.Condition[c.operator]) s.Condition[c.operator] = {};
             s.Condition[c.operator][c.key] = valFinal;
          });
          
          if (Object.keys(s.Condition).length === 0) {
            delete s.Condition; 
          }
        }
        return s;
      })
    };
  };

  const handleOpenModal = (policy?: any) => {
    if (policy) {
      setEditingPolicy(policy);
      setFormData({
        policy_name: policy.policy_name,
        description: policy.description || "",
        document: JSON.stringify(policy.document, null, 2)
      });
      try {
        parseDocumentToVisual(policy.document);
      } catch {}
    } else {
      setEditingPolicy(null);
      setFormData({
        policy_name: "",
        description: "",
        document: JSON.stringify(DEFAULT_POLICY_DOCUMENT, null, 2)
      });
      setPolicyVersion("2024-07-17");
      setStatements([
        {
          Sid: "OwnExampleRecords",
          Effect: "Allow",
          Action: ["example-records:Read", "example-records:Write"],
          Resource: ["arn:pbac-template:example-records:*"],
          Condition: [{ operator: "StringEquals", key: "resource:owner_id", value: "${request:user.id}" }]
        }
      ]);
    }
    setIsJsonMode(false);
    setBuilderMode("simple");
    setIsModalOpen(true);
  };

  const handleToggleJsonMode = () => {
    if (!isJsonMode) {
      const newDoc = JSON.stringify(compileVisualToDocument(), null, 2);
      setFormData({ ...formData, document: newDoc });
      setIsJsonMode(true);
    } else {
      try {
        const parsed = JSON.parse(formData.document);
        const success = parseDocumentToVisual(parsed);
        if (success) {
          setIsJsonMode(false);
        } else {
          setToast({ tone: "error", message: "The JSON does not have a valid Statement array for the visual builder." });
        }
      } catch {
        setToast({ tone: "error", message: "Invalid JSON. Please fix it before switching to the visual editor." });
      }
    }
  };

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault();
    setSaving(true);
    
    try {
      let finalDocument = null;
      if (!isJsonMode) {
        finalDocument = compileVisualToDocument();
      } else {
        finalDocument = JSON.parse(formData.document);
      }

      const url = editingPolicy ? `/api/policies/${editingPolicy.policy_id}` : "/api/policies";
      const method = editingPolicy ? "PUT" : "POST";
      
      const res = await fetch(url, {
        method,
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          policy_name: formData.policy_name,
          description: formData.description,
          document: finalDocument
        })
      });

      if (res.ok) {
        setIsModalOpen(false);
        setToast({ tone: "success", message: "Policy saved." });
        fetchPolicies();
      } else {
        const error = await res.json();
        setToast({ tone: "error", message: error.error || "Failed to save policy" });
      }
    } catch {
      setToast({ tone: "error", message: "Invalid JSON document" });
    } finally {
      setSaving(false);
    }
  };

  const handleDelete = async () => {
    if (!policyPendingDelete) return;
    const res = await fetch(`/api/policies/${policyPendingDelete.policy_id}`, {
      method: "DELETE",
    });
    if (res.ok) {
      setToast({ tone: "success", message: "Policy deleted." });
      setPolicyPendingDelete(null);
      fetchPolicies();
    } else {
      const error = await res.json();
      setToast({ tone: "error", message: error.error || "Failed to delete policy" });
    }
  };

  // Visual Builder Actions
  const addStatement = () => setStatements([...statements, { Effect: "Allow", Action: [], Resource: [], Condition: [] }]);
  const removeStatement = (index: number) => setStatements(statements.filter((_, i) => i !== index));
  const updateStatement = (index: number, field: keyof Statement, value: any) => {
    const newStatements = [...statements];
    newStatements[index] = { ...newStatements[index], [field]: value };
    setStatements(newStatements);
  };

  const addCondition = (stmtIndex: number) => {
    const newStatements = [...statements];
    if (!newStatements[stmtIndex].Condition) newStatements[stmtIndex].Condition = [];
    newStatements[stmtIndex].Condition!.push({ operator: "StringEquals", key: "", value: "" });
    setStatements(newStatements);
  };
  const removeCondition = (stmtIndex: number, condIndex: number) => {
    const newStatements = [...statements];
    newStatements[stmtIndex].Condition = newStatements[stmtIndex].Condition!.filter((_, i) => i !== condIndex);
    setStatements(newStatements);
  };
  const updateCondition = (stmtIndex: number, condIndex: number, field: keyof ConditionItem, value: string) => {
    const newStatements = [...statements];
    newStatements[stmtIndex].Condition![condIndex] = { ...newStatements[stmtIndex].Condition![condIndex], [field]: value };
    setStatements(newStatements);
  };

  // Helper for Simple Mode to map selections back to Action/Resource arrays
  const updateSimpleSelections = (index: number, module: string, permissions: string[]) => {
    const newStatements = [...statements];
    let actions: string[] = [];
    let resources: string[] = [];

    if (module === "*") {
      if (permissions.length > 0) {
        actions = ["*"];
        resources = ["*"];
      }
    } else {
      if (permissions.includes("read")) actions.push(`${module}:Read`);
      if (permissions.includes("write")) actions.push(`${module}:Write`);
      if (permissions.includes("delete")) actions.push(`${module}:Delete`);
      if (permissions.includes("execute")) actions.push(`${module}:Execute`);
      resources = [`arn:pbac-template:${module}:*`];
    }
    
    // If no permissions selected, clear out
    if (permissions.length === 0) {
      actions = [];
      resources = [];
    }

    newStatements[index] = { ...newStatements[index], Action: actions, Resource: resources };
    setStatements(newStatements);
  };

  const setConditionTemplate = (index: number, templateId: string) => {
    const newStatements = [...statements];
    const template = CONDITION_TEMPLATES.find((item) => item.id === templateId);

    newStatements[index] = {
      ...newStatements[index],
      Condition: template
        ? Object.entries(template.condition.StringEquals).map(([key, value]) => ({
            operator: "StringEquals",
            key,
            value,
          }))
        : [],
    };

    setStatements(newStatements);
  };

  const getConditionTemplateId = (statement: Statement) => {
    if (!statement.Condition || statement.Condition.length === 0) return "all";

    for (const template of CONDITION_TEMPLATES) {
      const [key, value] = Object.entries(template.condition.StringEquals)[0];
      const matches = statement.Condition.some((condition) =>
        condition.operator === "StringEquals" &&
        condition.key === key &&
        condition.value === value
      );
      if (matches) return template.id;
    }

    return "custom";
  };

  const applyJsonTemplate = (templateId: string) => {
    const template = CONDITION_TEMPLATES.find((item) => item.id === templateId);
    const document = {
      Version: "2024-07-17",
      Statement: [
        {
          Sid: templateId === "same-org-unit" ? "SameOrganizationExampleRecords" : "ScopedExampleRecords",
          Effect: "Allow",
          Action: ["example-records:Read", "example-records:Write"],
          Resource: ["arn:pbac-template:example-records:*"],
          ...(template ? { Condition: template.condition } : {}),
        }
      ]
    };

    setFormData({ ...formData, document: JSON.stringify(document, null, 2) });
  };

  if (loading) {
    return <div className="py-12 flex justify-center"><Loader2 className="animate-spin text-gray-400" size={32} /></div>;
  }

  const totalPages = Math.max(1, Math.ceil(filteredPolicies.length / pageSize));
  const paginatedPolicies = filteredPolicies.slice((page - 1) * pageSize, page * pageSize);

  return (
    <div className="space-y-5">
      <AdminToast toast={toast} onClose={() => setToast(null)} />
      <div className="flex flex-col gap-4 rounded-[1.5rem] border border-stone-200 bg-[#FBFAF6] p-5 lg:flex-row lg:items-center lg:justify-between">
        <div>
          <h2 className="text-xl font-black text-stone-950">Policy Library</h2>
          <p className="text-sm text-stone-500">Reusable PBAC rules with actions, resources, and conditions. Keep wildcard policies easy to spot.</p>
        </div>
        <div className="grid gap-2 md:grid-cols-[1fr_auto_auto_auto_auto]">
          <input className="h-10 rounded-xl border border-stone-200 px-3 text-sm" placeholder="Search policies, actions, resources..." value={query} onChange={(event) => setQuery(event.target.value)} />
          <select className="h-10 rounded-xl border border-stone-200 bg-white px-3 text-sm" value={moduleFilter} onChange={(event) => setModuleFilter(event.target.value)}>
            <option value="all">All modules</option>
            {AVAILABLE_MODULES.filter((module) => module !== "*").map((module) => <option key={module} value={module}>{module}</option>)}
          </select>
          <select className="h-10 rounded-xl border border-stone-200 bg-white px-3 text-sm" value={conditionFilter} onChange={(event) => setConditionFilter(event.target.value)}>
            <option value="all">All conditions</option>
            <option value="conditioned">Has condition</option>
            <option value="unconditioned">No condition</option>
          </select>
          <select className="h-10 rounded-xl border border-stone-200 bg-white px-3 text-sm" value={pageSize} onChange={(event) => setPageSize(Number(event.target.value))}>
            <option value={10}>10 rows</option>
            <option value={25}>25 rows</option>
            <option value={50}>50 rows</option>
          </select>
          <PermissionGate action="auth:Write" resource="arn:pbac-template:auth:policies" mode="hide">
            <Button onClick={() => handleOpenModal()} className="bg-stone-950 text-white shadow-sm hover:bg-stone-800">
              <Plus size={16} className="mr-2" /> Create Policy
            </Button>
          </PermissionGate>
        </div>
      </div>

      <PermissionGate action="auth:Write" resource="arn:pbac-template:auth:policies">
        <div className="hidden" />
      </PermissionGate>

      <div className="overflow-x-auto rounded-[1.5rem] border border-stone-200 bg-white shadow-sm">
        <table className="min-w-[920px] w-full text-sm text-left">
          <thead className="border-b border-stone-200 bg-[#F8F5EC] text-stone-700">
            <tr>
              <th className="px-6 py-4 font-bold">Policy Rule</th>
              <th className="px-6 py-4 font-bold">Modules</th>
              <th className="px-6 py-4 font-bold">Shape</th>
              <th className="px-6 py-4 font-bold text-right">Actions</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-stone-100 bg-white">
            {paginatedPolicies.map(p => {
              const facts = policyFacts(p);

              return (
              <tr key={p.policy_id} className="hover:bg-[#FBFAF6] transition-colors">
                <td className="px-6 py-5">
                  <div className="font-black text-stone-950">{p.policy_name}</div>
                  <div className="mt-1 max-w-xl text-sm text-stone-500">{p.description || "-"}</div>
                </td>
                <td className="px-6 py-5">
                  <div className="flex flex-wrap gap-2">
                    {facts.modules.slice(0, 5).map((module) => (
                      <span key={module} className="rounded-full bg-stone-100 px-2.5 py-1 text-xs font-semibold text-stone-700">{module}</span>
                    ))}
                  </div>
                </td>
                <td className="px-6 py-5">
                  <div className="flex flex-wrap gap-2">
                    <span className="rounded-full bg-stone-100 px-2.5 py-1 text-xs font-semibold text-stone-700">{facts.statements.length} statements</span>
                    <span className={`rounded-full px-2.5 py-1 text-xs font-bold ${facts.hasWildcard ? "bg-red-50 text-red-700 ring-1 ring-red-100" : "bg-emerald-50 text-emerald-800 ring-1 ring-emerald-100"}`}>{facts.hasWildcard ? "Wildcard" : "Scoped"}</span>
                    <span className={`rounded-full px-2.5 py-1 text-xs font-bold ${facts.hasConditions ? "bg-amber-100 text-amber-950" : "bg-stone-100 text-stone-600"}`}>{facts.hasConditions ? "Conditional" : "Unconditional"}</span>
                  </div>
                </td>
                <td className="px-6 py-5 text-right space-x-2">
                  <PermissionGate action="auth:Write" resource="arn:pbac-template:auth:policies" mode="hide">
                    <Button variant="ghost" size="sm" onClick={() => handleOpenModal(p)}>
                      <Edit size={14} className="mr-1" /> Edit
                    </Button>
                    <Button variant="ghost" size="sm" className="text-red-600 hover:bg-red-50 hover:text-red-700" onClick={() => setPolicyPendingDelete(p)}>
                      <Trash2 size={14} className="mr-1" /> Delete
                    </Button>
                  </PermissionGate>
                </td>
              </tr>
              );
            })}
            {filteredPolicies.length === 0 && (
              <tr>
                <td colSpan={4} className="px-6 py-12 text-center text-gray-500 bg-white">No policies match the current filters.</td>
              </tr>
            )}
          </tbody>
        </table>
        <div className="flex flex-col gap-3 border-t border-stone-100 bg-[#FBFAF6] px-6 py-4 text-sm text-stone-600 md:flex-row md:items-center md:justify-between">
          <span>Showing {filteredPolicies.length === 0 ? 0 : (page - 1) * pageSize + 1}-{Math.min(page * pageSize, filteredPolicies.length)} of {filteredPolicies.length} policies</span>
          <div className="flex items-center gap-2">
            <Button variant="outline" size="sm" disabled={page === 1} onClick={() => setPage((current) => Math.max(1, current - 1))}>Previous</Button>
            <span className="font-mono text-xs">Page {page} / {totalPages}</span>
            <Button variant="outline" size="sm" disabled={page === totalPages} onClick={() => setPage((current) => Math.min(totalPages, current + 1))}>Next</Button>
          </div>
        </div>
      </div>

      {isModalOpen && (
        <div className="fixed inset-0 z-[100] flex items-center justify-center p-4 sm:p-6 bg-[#EEF1F6]/80 backdrop-blur-sm">
          <div className="bg-[#FFFFFF] rounded-2xl shadow-[0_20px_60px_rgba(27,36,56,0.18),0_2px_8px_rgba(27,36,56,0.06)] w-full max-w-3xl flex flex-col max-h-[90vh] overflow-hidden border border-[#E2E5EB]">
            
            {/* Modal Header */}
            <div className="px-7 pt-6">
              <div className="flex items-start justify-between">
                <div>
                  <h1 className="text-[20px] font-bold text-[#1B2438] m-0 mb-1 leading-tight">
                    {editingPolicy ? "Edit access rule" : "Create access rule"}
                  </h1>
                  <p className="text-[13.5px] text-[#667085] m-0">Define permissions and control access.</p>
                </div>
                <button 
                  type="button"
                  onClick={() => setIsModalOpen(false)} 
                  className="text-[#667085] hover:bg-[#EEF1F6] p-1 rounded-md transition-colors"
                >
                  <X size={20} />
                </button>
              </div>

              {!isJsonMode && (
                <div className="inline-flex bg-[#EEF1F6] p-[3px] rounded-full mt-4 gap-0.5">
                  <button 
                    type="button"
                    onClick={() => setBuilderMode('simple')}
                    className={`px-3.5 py-1.5 text-[13px] font-semibold rounded-full transition-all ${builderMode === 'simple' ? 'bg-[#FFFFFF] text-[#1B2438] shadow-sm' : 'text-[#667085] hover:text-[#1B2438]'}`}
                  >
                    Simple
                  </button>
                  <button 
                    type="button"
                    onClick={() => setBuilderMode('advanced')}
                    className={`px-3.5 py-1.5 text-[13px] font-semibold rounded-full transition-all ${builderMode === 'advanced' ? 'bg-[#FFFFFF] text-[#1B2438] shadow-sm' : 'text-[#667085] hover:text-[#1B2438]'}`}
                  >
                    Advanced
                  </button>
                </div>
              )}
            </div>
            
            {/* Modal Body */}
            <form onSubmit={handleSave} className="flex flex-col flex-1 overflow-hidden min-h-0 mt-2">
              <div className="px-7 py-5 overflow-y-auto flex-1">
                
                <div className="grid grid-cols-2 gap-4 mb-6">
                  <div>
                    <label className="block text-[12.5px] font-semibold text-[#667085] uppercase tracking-[0.03em] mb-1.5">Rule name</label>
                    <input 
                      type="text" 
                      className="w-full px-3 py-2 border border-[#E2E5EB] rounded-lg text-[14px] text-[#1B2438] focus:outline-none focus:border-[#2F6F6E] focus:ring-[3px] focus:ring-[#2F6F6E]/15 transition-all"
                      value={formData.policy_name} 
                      onChange={(e) => setFormData({...formData, policy_name: e.target.value})}
                      required
                    />
                  </div>
                  <div>
                    <label className="block text-[12.5px] font-semibold text-[#667085] uppercase tracking-[0.03em] mb-1.5">Description</label>
                    <input 
                      type="text" 
                      className="w-full px-3 py-2 border border-[#E2E5EB] rounded-lg text-[14px] text-[#1B2438] focus:outline-none focus:border-[#2F6F6E] focus:ring-[3px] focus:ring-[#2F6F6E]/15 transition-all"
                      value={formData.description} 
                      onChange={(e) => setFormData({...formData, description: e.target.value})}
                    />
                  </div>
                </div>
                
                {isJsonMode ? (
                  <div className="space-y-3 h-full flex flex-col">
                    <label className="block text-[12.5px] font-semibold text-[#667085] uppercase tracking-[0.03em] mb-1.5">Raw JSON Document</label>
                    <div className="rounded-xl border border-[#E2E5EB] bg-[#FAFAFA] p-3">
                      <div className="mb-2 text-[12.5px] font-semibold uppercase tracking-[0.03em] text-[#667085]">Condition JSON templates</div>
                      <div className="flex flex-wrap gap-2">
                        {CONDITION_TEMPLATES.map((template) => (
                          <button
                            key={template.id}
                            type="button"
                            onClick={() => applyJsonTemplate(template.id)}
                            className="rounded-full border border-[#D6DBE6] bg-white px-3 py-1.5 text-[12.5px] font-semibold text-[#1B2438] hover:border-[#2F6F6E] hover:text-[#2F6F6E]"
                          >
                            {template.label}
                          </button>
                        ))}
                      </div>
                    </div>
                    <textarea 
                      className="w-full flex-1 min-h-[400px] p-4 text-[13px] font-mono border border-[#E2E5EB] rounded-xl focus:border-[#2F6F6E] focus:ring-[3px] focus:ring-[#2F6F6E]/15 outline-none bg-[#EEF1F6]/50 text-[#1B2438]"
                      value={formData.document}
                      onChange={(e) => setFormData({...formData, document: e.target.value})}
                      spellCheck={false}
                      required
                    />
                  </div>
                ) : (
                  <div className="space-y-4">
                    {statements.map((stmt, idx) => {
                      // Derive simple state from raw Action array
                      let currentModule = "*";
                      if (stmt.Resource.length > 0 && stmt.Resource[0].startsWith("arn:pbac-template:")) {
                        const parts = stmt.Resource[0].split(":");
                        if (parts.length >= 3) currentModule = parts[2];
                      }
                      
                      const hasRead = stmt.Action.includes(`${currentModule}:Read`) || stmt.Action.includes("*");
                      const hasWrite = stmt.Action.includes(`${currentModule}:Write`) || stmt.Action.includes("*");
                      const hasDelete = stmt.Action.includes(`${currentModule}:Delete`) || stmt.Action.includes("*");
                      
                      const isAllBlocked = stmt.Effect === "Deny" && stmt.Action.includes("*") && stmt.Resource.includes("*");
                      const showAdvanced = builderMode === "advanced";

                      return (
                        <div key={idx} className="border border-[#E2E5EB] rounded-xl p-5 mb-4 relative bg-white">
                          <div className="flex justify-between items-center mb-4">
                            <div className="flex items-center gap-3 w-full max-w-[280px]">
                              <span className="text-[13px] font-bold text-[#667085] uppercase tracking-[0.04em] shrink-0">Rule {idx + 1}</span>
                              <input 
                                type="text" 
                                className="w-full px-2.5 py-1.5 border border-[#E2E5EB] rounded-lg text-[13px] font-mono text-[#1B2438] focus:border-[#2F6F6E] focus:outline-none placeholder-[#9BA4B5]"
                                value={stmt.Sid || ""}
                                onChange={(e) => updateStatement(idx, "Sid", e.target.value)}
                                placeholder="Statement ID (required)"
                                required
                              />
                            </div>
                            <button 
                              type="button" 
                              onClick={() => removeStatement(idx)}
                              className="text-[#667085] hover:bg-[#EEF1F6] hover:text-[#B54708] p-1.5 rounded-md transition-colors"
                              title="Delete rule"
                            >
                              <Trash2 size={16} />
                            </button>
                          </div>
                          
                          {/* Effect Toggle */}
                          <div className="flex gap-2.5 mb-4">
                            <button 
                              type="button"
                              onClick={() => updateStatement(idx, "Effect", "Allow")}
                              className={`flex-1 p-3 rounded-[10px] border-[1.5px] text-left transition-all ${stmt.Effect === 'Allow' ? 'border-[#1F6F5C] bg-[#EAF6F2] text-[#1F6F5C]' : 'border-[#E2E5EB] bg-white text-[#667085] hover:bg-[#EEF1F6]'}`}
                            >
                              <div className="text-[14px] font-semibold flex items-center">
                                <span className={`w-2 h-2 rounded-full mr-2 ${stmt.Effect === 'Allow' ? 'bg-[#1F6F5C]' : 'bg-[#E2E5EB]'}`}></span> Allow
                              </div>
                              <small className="block font-normal text-[12px] mt-0.5 ml-4">Give access</small>
                            </button>
                            <button 
                              type="button"
                              onClick={() => updateStatement(idx, "Effect", "Deny")}
                              className={`flex-1 p-3 rounded-[10px] border-[1.5px] text-left transition-all ${stmt.Effect === 'Deny' ? 'border-[#B54708] bg-[#FDF1E8] text-[#B54708]' : 'border-[#E2E5EB] bg-white text-[#667085] hover:bg-[#EEF1F6]'}`}
                            >
                              <div className="text-[14px] font-semibold flex items-center">
                                <span className={`w-2 h-2 rounded-full mr-2 ${stmt.Effect === 'Deny' ? 'bg-[#B54708]' : 'bg-[#E2E5EB]'}`}></span> Block
                              </div>
                              <small className="block font-normal text-[12px] mt-0.5 ml-4">Take access away</small>
                            </button>
                          </div>

                          {!showAdvanced && (
                            <>
                              {isAllBlocked ? (
                                <div className="flex gap-2.5 bg-[#FDF1E8] border border-[#FBE3CC] text-[#8A3B0C] rounded-lg p-3 text-[13px] mb-4 items-start">
                                  <span>⚠️</span>
                                  <div>
                                    <strong>This rule currently blocks everything, for everyone.</strong><br/>
                                    It applies to every action on every resource. Narrow it down in Advanced mode, or confirm this is intentional.
                                  </div>
                                </div>
                              ) : (
                                <>
                                  <div className="flex items-center gap-2 flex-wrap text-[14.5px] mb-3 leading-loose text-[#1B2438]">
                                    <span>{stmt.Effect === 'Allow' ? 'Allow access to' : 'Block access to'}</span>
                                    <select 
                                      className="px-2.5 py-1.5 border border-[#E2E5EB] rounded-lg text-[14px] font-semibold bg-white text-[#1B2438] focus:outline-none focus:border-[#2F6F6E]"
                                      value={currentModule}
                                      onChange={(e) => {
                                        const mod = e.target.value;
                                        updateSimpleSelections(idx, mod, ["read"]);
                                      }}
                                    >
                                      {AVAILABLE_MODULES.map(m => <option key={m} value={m}>{m === '*' ? 'Everything (All Modules)' : m.charAt(0).toUpperCase() + m.slice(1)}</option>)}
                                    </select>
                                    <span>for:</span>
                                  </div>

                                  <div className="flex flex-col gap-2 mt-2 mb-1">
                                    <label className="flex items-center gap-2.5 p-2 px-3 border border-[#E2E5EB] rounded-lg cursor-pointer hover:border-[#2F6F6E] transition-colors">
                                      <input 
                                        type="checkbox" 
                                        className="w-4 h-4 accent-[#2F6F6E] rounded"
                                        checked={hasRead}
                                        onChange={(e) => {
                                          const perms = [];
                                          if (e.target.checked) perms.push("read");
                                          if (hasWrite) perms.push("write");
                                          if (hasDelete) perms.push("delete");
                                          updateSimpleSelections(idx, currentModule, perms);
                                        }}
                                      />
                                      <span className="text-[14px] text-[#1B2438] font-medium">View records</span>
                                      <span className="text-[#667085] text-[12.5px] ml-auto">read only</span>
                                    </label>
                                    <label className="flex items-center gap-2.5 p-2 px-3 border border-[#E2E5EB] rounded-lg cursor-pointer hover:border-[#2F6F6E] transition-colors">
                                      <input 
                                        type="checkbox" 
                                        className="w-4 h-4 accent-[#2F6F6E] rounded"
                                        checked={hasWrite}
                                        onChange={(e) => {
                                          const perms = [];
                                          if (hasRead) perms.push("read");
                                          if (e.target.checked) perms.push("write");
                                          if (hasDelete) perms.push("delete");
                                          updateSimpleSelections(idx, currentModule, perms);
                                        }}
                                      />
                                      <span className="text-[14px] text-[#1B2438] font-medium">Create and Edit</span>
                                      <span className="text-[#667085] text-[12.5px] ml-auto">insert, update</span>
                                    </label>
                                    <label className="flex items-center gap-2.5 p-2 px-3 border border-[#E2E5EB] rounded-lg cursor-pointer hover:border-[#2F6F6E] transition-colors">
                                      <input 
                                        type="checkbox" 
                                        className="w-4 h-4 accent-[#2F6F6E] rounded"
                                        checked={hasDelete}
                                        onChange={(e) => {
                                          const perms = [];
                                          if (hasRead) perms.push("read");
                                          if (hasWrite) perms.push("write");
                                          if (e.target.checked) perms.push("delete");
                                          updateSimpleSelections(idx, currentModule, perms);
                                        }}
                                      />
                                      <span className="text-[14px] text-[#1B2438] font-medium">Delete records</span>
                                      <span className="text-[#667085] text-[12.5px] ml-auto">destructive</span>
                                    </label>
                                  </div>

                                  <div className="mt-4 rounded-xl border border-[#E2E5EB] bg-[#FAFAFA] p-3">
                                    <label className="block text-[12.5px] font-semibold text-[#667085] uppercase tracking-[0.03em] mb-1.5">Which records?</label>
                                    <select
                                      className="w-full rounded-lg border border-[#E2E5EB] bg-white px-3 py-2 text-[14px] text-[#1B2438] focus:border-[#2F6F6E] focus:outline-none"
                                      value={getConditionTemplateId(stmt)}
                                      onChange={(event) => setConditionTemplate(idx, event.target.value)}
                                    >
                                      <option value="all">All records allowed by the selected resource</option>
                                      {CONDITION_TEMPLATES.map((template) => (
                                        <option key={template.id} value={template.id}>{template.label}</option>
                                      ))}
                                      <option value="custom" disabled>Custom condition configured in Advanced mode</option>
                                    </select>
                                    <p className="mt-2 text-[12.5px] leading-5 text-[#667085]">
                                      Use scoped options for non-admin roles so table APIs can filter rows before returning data.
                                    </p>
                                  </div>
                                </>
                              )}

                              {/* Summary Slip */}
                              <div className={`mt-4 rounded-[10px] p-3.5 border border-dashed relative ${stmt.Effect === 'Allow' ? 'bg-[#EAF6F2] border-[#1F6F5C]' : 'bg-[#FDF1E8] border-[#B54708]'}`}>
                                <div className={`text-[11px] font-extrabold tracking-[0.08em] uppercase mb-1 ${stmt.Effect === 'Allow' ? 'text-[#1F6F5C]' : 'text-[#B54708]'}`}>
                                  {stmt.Effect === 'Allow' ? '✓ Allow' : '✕ Block'}
                                </div>
                                <div className="text-[14px] leading-relaxed text-[#1B2438]">
                                  {isAllBlocked ? (
                                    <><strong>Everyone</strong> is blocked from doing <strong>everything</strong>, everywhere.</>
                                  ) : (
                                    <>
                                      This rule will {stmt.Effect === 'Allow' ? 'allow' : 'block'} <strong>{hasRead ? 'viewing' : ''}{hasRead && hasWrite ? ', ' : ''}{hasWrite ? 'editing' : ''}{(hasRead || hasWrite) && hasDelete ? ', and ' : ''}{hasDelete ? 'deleting' : ''}</strong> on <strong>{currentModule}</strong> records.
                                    </>
                                  )}
                                </div>
                              </div>
                            </>
                          )}

                          {showAdvanced && (
                            <div className="mt-2 pt-2">
                              <div className="grid grid-cols-1 md:grid-cols-2 gap-3.5 mb-3">
                                <div>
                                  <label className="block text-[12.5px] font-semibold text-[#667085] uppercase tracking-[0.03em] mb-1.5">Actions (raw)</label>
                                  <MultiSelect 
                                    options={[...AVAILABLE_ACTIONS]}
                                    values={stmt.Action}
                                    onChange={(vals) => updateStatement(idx, "Action", vals)}
                                    placeholder="Select actions..."
                                  />
                                </div>
                                <div>
                                  <label className="block text-[12.5px] font-semibold text-[#667085] uppercase tracking-[0.03em] mb-1.5">Resources (raw)</label>
                                  <MultiSelect 
                                    options={[...AVAILABLE_RESOURCES]}
                                    values={stmt.Resource}
                                    onChange={(vals) => updateStatement(idx, "Resource", vals)}
                                    placeholder="Select resources..."
                                  />
                                </div>
                              </div>
                              
                              <div className="border-t border-[#E2E5EB] border-dashed pt-3 mt-3">
                                <div className="flex items-center justify-between mb-2">
                                  <label className="block text-[12.5px] font-semibold text-[#667085] uppercase tracking-[0.03em]">Conditions (Raw JSON equivalent)</label>
                                  <button type="button" onClick={() => addCondition(idx)} className="text-[12px] font-semibold text-[#2F6F6E] flex items-center hover:underline">
                                    <PlusCircle size={12} className="mr-1" /> Add
                                  </button>
                                </div>
                                {stmt.Condition && stmt.Condition.length > 0 && (
                                  <div className="space-y-2">
                                    {stmt.Condition.map((cond, cIdx) => (
                                      <div key={cIdx} className="grid grid-cols-[120px_1fr_1fr_auto] gap-2 items-center">
                                        <select 
                                          className="px-2 py-1.5 border border-[#E2E5EB] rounded-lg text-[13px] bg-white text-[#1B2438] focus:border-[#2F6F6E] focus:outline-none"
                                          value={cond.operator}
                                          onChange={(e) => updateCondition(idx, cIdx, "operator", e.target.value)}
                                        >
                                          {COMMON_OPERATORS.map(op => <option key={op} value={op}>{op}</option>)}
                                        </select>
                                        <input 
                                          type="text"
                                          list="pbac-condition-keys"
                                          placeholder="Key (e.g. request:Department)" 
                                          className="px-2 py-1.5 border border-[#E2E5EB] rounded-lg text-[13px] font-mono focus:border-[#2F6F6E] focus:outline-none"
                                          value={cond.key}
                                          onChange={(e) => updateCondition(idx, cIdx, "key", e.target.value)}
                                        />
                                        <datalist id="pbac-condition-keys">
                                          {AVAILABLE_CONDITION_KEYS.map((key) => (
                                            <option key={key} value={key} />
                                          ))}
                                        </datalist>
                                        <input 
                                          type="text"
                                          placeholder="Value" 
                                          className="px-2 py-1.5 border border-[#E2E5EB] rounded-lg text-[13px] font-mono focus:border-[#2F6F6E] focus:outline-none"
                                          value={cond.value}
                                          onChange={(e) => updateCondition(idx, cIdx, "value", e.target.value)}
                                        />
                                        <button type="button" onClick={() => removeCondition(idx, cIdx)} className="text-[#667085] hover:text-[#B54708] p-1 rounded transition-colors">
                                          <X size={16} />
                                        </button>
                                      </div>
                                    ))}
                                  </div>
                                )}
                              </div>
                            </div>
                          )}
                        </div>
                      );
                    })}
                    
                    <button 
                      type="button" 
                      onClick={addStatement}
                      className="w-full p-3 border-[1.5px] border-dashed border-[#E2E5EB] bg-transparent rounded-[10px] text-[#667085] font-semibold text-[13.5px] cursor-pointer transition-colors hover:border-[#2F6F6E] hover:text-[#2F6F6E]"
                    >
                      + Add another rule
                    </button>
                  </div>
                )}
              </div>

              <div className="px-7 py-4 border-t border-[#E2E5EB] bg-[#FAFAFA] flex justify-between items-center shrink-0">
                <button 
                  type="button"
                  onClick={handleToggleJsonMode}
                  className="text-[#2F6F6E] font-semibold text-[13px] hover:underline"
                >
                  {isJsonMode ? "Switch to Visual Builder" : "Switch to JSON Editor"}
                </button>
                <div className="flex gap-2.5">
                  <button 
                    type="button" 
                    onClick={() => setIsModalOpen(false)}
                    className="px-4 py-2 rounded-lg font-semibold text-[14px] border border-[#E2E5EB] bg-white text-[#1B2438] hover:bg-[#EEF1F6] transition-colors"
                  >
                    Cancel
                  </button>
                  <button 
                    type="submit" 
                    disabled={saving} 
                    className="px-4 py-2 rounded-lg font-semibold text-[14px] border border-[#2F6F6E] bg-[#2F6F6E] text-white hover:bg-[#255756] transition-colors flex items-center"
                  >
                    {saving && <Loader2 className="mr-2 h-4 w-4 animate-spin" />}
                    Save policy
                  </button>
                </div>
              </div>
            </form>

          </div>
        </div>
      )}
      <ConfirmActionDialog
        open={Boolean(policyPendingDelete)}
        title="Delete policy?"
        description={`Delete ${policyPendingDelete?.policy_name || "this policy"}? Roles or users depending on this policy may lose access immediately.`}
        confirmLabel="Delete policy"
        onCancel={() => setPolicyPendingDelete(null)}
        onConfirm={handleDelete}
      />
    </div>
  );
}
