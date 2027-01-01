"use client";

import Image from "next/image";
import { useEffect, useState, type ChangeEvent } from "react";
import {
  deleteRow as deleteSupabaseRow,
  insertRow,
  queryRows,
  updateRow as updateSupabaseRow,
} from "../lib/supabase";
import styles from "./admin.module.css";

type Primitive = string | number | boolean | null;
type ContentRow = Record<string, Primitive> & { id: string };
type InputType = "text" | "url" | "number" | "textarea" | "checkbox" | "select";

type FieldDefinition = {
  key: string;
  label: string;
  type: InputType;
  placeholder?: string;
  options?: { label: string; value: string }[];
};

type EditorDefinition = {
  table: string;
  title: string;
  description: string;
  query: string;
  allowAdd?: boolean;
  allowDelete?: boolean;
  maxRows?: number;
  fields: FieldDefinition[];
  newRow?: Omit<ContentRow, "id">;
};

const editors: EditorDefinition[] = [
  {
    table: "collection_cards",
    title: "Collection cards",
    description:
      "Manage the existing public collection cards, including their Cloudinary image, copy, button, visibility, and order.",
    query: "select=*&order=sort_order.asc",
    fields: [
      { key: "eyebrow", label: "Category", type: "text", placeholder: "COMMUNITY" },
      { key: "title", label: "Title", type: "text" },
      { key: "description", label: "Description", type: "textarea" },
      { key: "button_label", label: "Button label", type: "text" },
      { key: "button_url", label: "Button link", type: "url" },
      {
        key: "image_url",
        label: "Cloudinary background image",
        type: "url",
        placeholder: "https://res.cloudinary.com/...",
      },
      { key: "is_featured", label: "Most popular badge", type: "checkbox" },
      { key: "sort_order", label: "Position order", type: "number" },
      { key: "is_active", label: "Visible", type: "checkbox" },
    ],
    newRow: {
      eyebrow: "CATEGORY",
      title: "New collection",
      description: "Add a short description.",
      button_label: "View item",
      button_url: "",
      image_url: "",
      is_featured: false,
      sort_order: 1,
      is_active: true,
    },
  },
  {
    table: "access_plans",
    title: "Pricing tiers",
    description:
      "Edit the fixed Tool, Premium, and Creator tiers. Price controls the public Buy button and checkout amount. Tier text appears beneath the three tier buttons on the Pricing page.",
    query: "select=*&order=sort_order.asc",
    allowAdd: false,
    allowDelete: false,
    fields: [
      { key: "title", label: "Plan title", type: "text" },
      { key: "price_php", label: "Price (PHP)", type: "number" },
      { key: "description", label: "Tier text", type: "textarea" },
      { key: "show_description", label: "Show tier text", type: "checkbox" },
      { key: "badge", label: "Small badge / home card badge", type: "text" },
      { key: "features", label: "Home card features — one bullet per line", type: "textarea" },
      { key: "button_label", label: "Home card button label", type: "text" },
      { key: "button_url", label: "Checkout link", type: "url" },
      { key: "checkout_enabled", label: "Checkout enabled", type: "checkbox" },
      { key: "is_active", label: "Show this tier", type: "checkbox" },
    ],
  },
  {
    table: "pricing_page_settings",
    title: "Pricing page settings",
    description: "Control Pricing-page sections without changing membership entitlement logic.",
    query: "select=*&id=eq.main&limit=1",
    allowAdd: false,
    allowDelete: false,
    fields: [{ key: "faq_enabled", label: "Show Pricing FAQ section", type: "checkbox" }],
  },
  {
    table: "pricing_faqs",
    title: "Pricing FAQ",
    description: "Edit, reorder, show, hide, add, or remove questions shown on the Pricing page.",
    query: "select=*&order=sort_order.asc",
    fields: [
      { key: "question", label: "Question", type: "text" },
      { key: "answer", label: "Answer", type: "textarea" },
      { key: "sort_order", label: "Position order", type: "number" },
      { key: "is_active", label: "Visible", type: "checkbox" },
    ],
    newRow: {
      question: "New pricing question",
      answer: "Add the answer here.",
      sort_order: 1,
      is_active: true,
    },
  },
  {
    table: "payment_settings",
    title: "Easy payments",
    description:
      "Edit the Easy Payments heading, description, GCash details, Cloudinary QR image, and optional QR click link.",
    query: "select=*&id=eq.main&limit=1",
    allowAdd: false,
    allowDelete: false,
    fields: [
      { key: "eyebrow", label: "Section label", type: "text" },
      { key: "heading", label: "Main heading", type: "text" },
      { key: "description", label: "Description", type: "textarea" },
      { key: "payment_label", label: "Payment label", type: "text" },
      { key: "payment_number", label: "GCash number", type: "text" },
      {
        key: "qr_image_url",
        label: "Cloudinary QR image URL",
        type: "url",
        placeholder: "https://res.cloudinary.com/...",
      },
      { key: "qr_target_url", label: "Optional QR click link", type: "url" },
      { key: "qr_alt_text", label: "QR image alt text", type: "text" },
      { key: "is_active", label: "Show Easy Payments", type: "checkbox" },
    ],
  },
];

function cleanPayload(row: ContentRow) {
  const payload: Record<string, Primitive> = {};
  Object.entries(row).forEach(([key, value]) => {
    if (["id", "created_at", "updated_at"].includes(key)) return;
    payload[key] = value;
  });
  return payload;
}

function rowHeading(editor: EditorDefinition, row: ContentRow, index: number) {
  if (editor.table === "payment_settings") return "Easy Payments settings";
  if (editor.table === "pricing_page_settings") return "Pricing page settings";
  if (editor.table === "pricing_faqs") return String(row.question || `Question ${index + 1}`);
  return String(row.title || row.alt_text || row.eyebrow || `Item ${index + 1}`);
}

// Mounted only after Workspace verifies the signed-in site administrator.
export default function AdminClient({ activeTable }: { activeTable: string }) {
  const [rows, setRows] = useState<Record<string, ContentRow[]>>({});
  const [busyId, setBusyId] = useState("");
  const [messages, setMessages] = useState<Record<string, string>>({});
  const notice = messages[activeTable] || "";
  function setNotice(message: string) {
    setMessages((current) => ({ ...current, [activeTable]: message }));
  }

  useEffect(() => {
    let cancelled = false;
    for (const { table, query } of editors) {
      queryRows<ContentRow>(table, query, true)
        .then(({ data, error }) => {
          if (cancelled) return;
          if (error) throw Error(error.message);
          setRows((current) => ({ ...current, [table]: data || [] }));
        })
        .catch(() => {
          if (!cancelled)
            setMessages((current) => ({
              ...current,
              [table]: "Could not load this section. Reload to try again.",
            }));
        });
    }
    return () => {
      cancelled = true;
    };
  }, []);

  function updateRow(table: string, id: string, key: string, value: Primitive) {
    setRows((current) => ({
      ...current,
      [table]: (current[table] || []).map((row) => (row.id === id ? { ...row, [key]: value } : row)),
    }));
  }

  function addRow(editor: EditorDefinition) {
    if (editor.allowAdd === false || !editor.newRow) return;
    const currentRows = rows[editor.table] || [];
    if (editor.maxRows && currentRows.length >= editor.maxRows) {
      setNotice(`This section is limited to ${editor.maxRows} rows.`);
      return;
    }
    const nextOrder =
      currentRows.reduce((highest, row) => Math.max(highest, Number(row.sort_order) || 0), 0) + 1;
    const newRow: ContentRow = { id: `new-${crypto.randomUUID()}`, ...editor.newRow, sort_order: nextOrder };
    setRows((current) => ({ ...current, [editor.table]: [...(current[editor.table] || []), newRow] }));
  }

  async function saveRow(table: string, row: ContentRow) {
    setBusyId(row.id);
    setNotice("Saving…");
    const payload = cleanPayload(row);

    try {
      const { data, error } = row.id.startsWith("new-")
        ? await insertRow<ContentRow>(table, payload)
        : await updateSupabaseRow<ContentRow>(table, row.id, payload);
      if (error || !data) throw Error(error?.message || "Could not save this item.");
      setRows((current) => ({
        ...current,
        [table]: current[table].map((item) => (item.id === row.id ? data : item)),
      }));
      setNotice("Saved.");
    } catch (error) {
      setNotice(error instanceof Error ? error.message : "Save failed. Please retry.");
    } finally {
      setBusyId("");
    }
  }

  async function deleteRow(table: string, row: ContentRow) {
    if (!confirm("Delete this item?")) return;
    if (row.id.startsWith("new-")) {
      setRows((current) => ({
        ...current,
        [table]: (current[table] || []).filter((item) => item.id !== row.id),
      }));
      return;
    }
    setBusyId(row.id);
    try {
      const { error } = await deleteSupabaseRow(table, row.id);
      if (error) setNotice(error.message);
      else {
        setRows((current) => ({
          ...current,
          [table]: (current[table] || []).filter((item) => item.id !== row.id),
        }));
        setNotice("Deleted.");
      }
    } catch {
      setNotice("Delete failed. Please retry.");
    } finally {
      setBusyId("");
    }
  }

  const activeEditor = editors.find((editor) => editor.table === activeTable) || editors[0];
  const activeRows = rows[activeEditor.table] || [];
  const noticeIsError =
    Boolean(notice) &&
    !["Loading content…", "Content loaded.", "Saving…", "Saved.", "Deleted."].includes(notice);

  return (
    <div className={styles.adminWorkspace}>
      <section className={styles.editorHeader} aria-labelledby="active-editor-heading">
        <div>
          <p id="active-editor-heading">{activeEditor.description}</p>
        </div>
        {activeEditor.allowAdd !== false && (
          <button
            className={styles.primaryAction}
            type="button"
            onClick={() => addRow(activeEditor)}
            disabled={
              !rows[activeEditor.table] ||
              Boolean(activeEditor.maxRows && activeRows.length >= activeEditor.maxRows)
            }
          >
            Add item{activeEditor.maxRows ? ` (${activeRows.length}/${activeEditor.maxRows})` : ""}
          </button>
        )}
      </section>

      <p
        className={`${styles.notice} ${noticeIsError ? styles.noticeError : ""}`}
        role="status"
        aria-live="polite"
      >
        {notice}
      </p>

      {!activeRows.length && !notice && (
        <p role="status">{rows[activeEditor.table] ? "No items in this section." : "Loading content…"}</p>
      )}
      <section className={styles.rowGrid} aria-label={`${activeEditor.title} items`}>
        {activeRows.map((row, rowIndex) => {
          const previewUrl = activeEditor.table === "payment_settings" ? row.qr_image_url : row.image_url;

          return (
            <article key={row.id} inert={busyId === row.id} className={styles.rowCard}>
              <div className={styles.rowTop}>
                <div>
                  <span>{`Item ${rowIndex + 1}`}</span>
                  <strong>{rowHeading(activeEditor, row, rowIndex)}</strong>
                </div>
                {typeof previewUrl === "string" && previewUrl ? (
                  <Image src={previewUrl} width={72} height={72} unoptimized alt="Current preview" />
                ) : null}
              </div>

              <div className={styles.formGrid}>
                {activeEditor.fields.map((field) => {
                  const value = row[field.key];
                  if (field.type === "checkbox") {
                    return (
                      <label className={styles.checkboxLabel} key={field.key}>
                        <input
                          type="checkbox"
                          checked={Boolean(value)}
                          onChange={(event: ChangeEvent<HTMLInputElement>) =>
                            updateRow(activeEditor.table, row.id, field.key, event.target.checked)
                          }
                        />
                        <span>{field.label}</span>
                      </label>
                    );
                  }

                  if (field.type === "textarea") {
                    return (
                      <label className={styles.fullField} key={field.key}>
                        {field.label}
                        <textarea
                          value={String(value || "")}
                          placeholder={field.placeholder}
                          onChange={(event: ChangeEvent<HTMLTextAreaElement>) =>
                            updateRow(activeEditor.table, row.id, field.key, event.target.value)
                          }
                        />
                      </label>
                    );
                  }

                  if (field.type === "select") {
                    return (
                      <label key={field.key}>
                        {field.label}
                        <select
                          value={String(value || "")}
                          onChange={(event: ChangeEvent<HTMLSelectElement>) =>
                            updateRow(activeEditor.table, row.id, field.key, event.target.value)
                          }
                        >
                          {field.options?.map((option) => (
                            <option value={option.value} key={option.value}>
                              {option.label}
                            </option>
                          ))}
                        </select>
                      </label>
                    );
                  }

                  return (
                    <label className={field.type === "url" ? styles.fullField : ""} key={field.key}>
                      {field.label}
                      <input
                        type={field.type}
                        value={field.type === "number" ? Number(value || 0) : String(value || "")}
                        placeholder={field.placeholder}
                        onChange={(event: ChangeEvent<HTMLInputElement>) =>
                          updateRow(
                            activeEditor.table,
                            row.id,
                            field.key,
                            field.type === "number" ? Number(event.target.value) : event.target.value,
                          )
                        }
                      />
                    </label>
                  );
                })}
              </div>

              <div className={styles.rowActions}>
                <button
                  className={styles.primaryAction}
                  type="button"
                  onClick={() => saveRow(activeEditor.table, row)}
                  disabled={!!busyId}
                >
                  {busyId === row.id ? "Saving…" : "Save item"}
                </button>
                {activeEditor.allowDelete !== false && (
                  <button
                    className={styles.dangerButton}
                    type="button"
                    onClick={() => deleteRow(activeEditor.table, row)}
                    disabled={!!busyId}
                  >
                    Delete
                  </button>
                )}
              </div>
            </article>
          );
        })}
      </section>
    </div>
  );
}
