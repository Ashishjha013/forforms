"use client";

import { use, useCallback, useRef, useState, useSyncExternalStore } from "react";
import { AlignLeft, AtSign, CircleDot, Hash, LockKeyhole, Pencil } from "lucide-react";
import {
  FieldInspector,
  FIELD_TYPES,
  FIELD_TYPE_LABELS,
  type FieldType,
  type FieldFormValues,
} from "~/components/form-builder/field-inspector";
import { ForFormsLoading, ForFormsMascot, WebThread } from "~/components/forforms";
import {
  AlertDialog,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
} from "~/components/ui/alert-dialog";
import { Button } from "~/components/ui/button";
import { FieldError } from "~/components/ui/field";
import {
  useCreateField,
  useDeleteField,
  useGetFields,
  useListForms,
  useUpdateField,
} from "~/hooks/api/form";
import { apiErrorCode } from "~/lib/api-error";

type FieldRow = NonNullable<ReturnType<typeof useGetFields>["fields"]>[number];
type Selection = { type: FieldType } | { field: FieldRow };

const icons = {
  TEXT: { icon: AlignLeft, tone: "bg-accent text-(--cinema-blue)" },
  NUMBER: { icon: Hash, tone: "bg-accent text-(--cinema-blue)" },
  EMAIL: {
    icon: AtSign,
    tone: "bg-accent text-(--cinema-blue)",
  },
  YES_NO: {
    icon: CircleDot,
    tone: "bg-accent text-(--cinema-rim)",
  },
  PASSWORD: {
    icon: LockKeyhole,
    tone: "bg-accent text-(--cinema-rim)",
  },
};

const desktopMedia = "(min-width: 1200px)";
function subscribeViewport(listener: () => void) {
  const media = window.matchMedia(desktopMedia);
  media.addEventListener("change", listener);
  return () => media.removeEventListener("change", listener);
}
const isDesktop = () => window.matchMedia(desktopMedia).matches;

function QuestionPreview({ field }: { field: FieldRow }) {
  if (field.type === "YES_NO") {
    return (
      <div aria-hidden="true" className="mt-2 grid gap-2 text-sm 2xl:text-base">
        {["Yes", "No"].map((option) => (
          <span key={option} className="flex items-center gap-2">
            <span className="size-4 rounded-full border border-input 2xl:size-5" />
            {option}
          </span>
        ))}
      </div>
    );
  }
  return (
    <div
      aria-hidden="true"
      className="mt-2 min-h-10 rounded-lg 2xl:min-h-12 border border-input px-3 py-2 text-sm text-muted-foreground 2xl:text-base [overflow-wrap:anywhere]"
    >
      {field.placeholder}
    </div>
  );
}

export default function FormBuilderPage({ params }: { params: Promise<{ id: string }> }) {
  const { id: formId } = use(params);
  const { forms } = useListForms();
  const form = forms?.find((item) => item.id === formId);
  const { fields, isLoading, error, refetch } = useGetFields(formId);
  const { createFieldAsync } = useCreateField(formId);
  const { updateFieldAsync } = useUpdateField(formId);
  const { deleteFieldAsync } = useDeleteField(formId);
  const [selection, setSelection] = useState<Selection | null>(null);
  const [deletion, setDeletion] = useState<FieldRow | null>(null);
  const [deleteError, setDeleteError] = useState(false);
  const [deleting, setDeleting] = useState(false);
  const [status, setStatus] = useState("");
  const [busy, setBusy] = useState(false);
  const opener = useRef<HTMLButtonElement>(null);
  const deleteOpener = useRef<HTMLButtonElement>(null);
  const firstPaletteItem = useRef<HTMLButtonElement>(null);
  const desktop = useSyncExternalStore(subscribeViewport, isDesktop, () => false);
  const onBusyChange = useCallback(
    (dirty: boolean, submitting: boolean) => setBusy(dirty || submitting),
    [],
  );
  const edited = selection && "field" in selection ? selection.field : null;

  function focusOpener() {
    (opener.current?.isConnected ? opener.current : firstPaletteItem.current)?.focus();
  }

  function select(next: Selection, source: HTMLButtonElement) {
    if (busy) return;
    opener.current = source;
    setStatus("");
    setSelection(next);
  }

  function close() {
    setSelection(null);
    setBusy(false);
    if (desktop) requestAnimationFrame(focusOpener);
  }

  async function save(values: FieldFormValues) {
    const { label, type, description, placeholder, isRequired } = values;
    const shared = { label, type, isRequired };
    if (edited) {
      await updateFieldAsync({
        ...shared,
        fieldId: edited.id,
        description: description || null,
        placeholder: placeholder || null,
      });
      setStatus("Field changes saved.");
    } else {
      await createFieldAsync({
        ...shared,
        formId,
        description: description || undefined,
        placeholder: placeholder || undefined,
      });
      setStatus("Field added.");
    }
  }

  async function remove() {
    if (!deletion || deleting) return;
    setDeleting(true);
    setDeleteError(false);
    try {
      await deleteFieldAsync({ fieldId: deletion.id });
      setDeletion(null);
      setStatus("Field deleted.");
      close();
    } catch {
      setDeleteError(true);
    } finally {
      setDeleting(false);
    }
  }

  if (error)
    return (
      <section className="builder-error">
        <h1>Form unavailable</h1>
        {apiErrorCode(error) === "NOT_FOUND" ? (
          <p>This form may have been removed or is no longer available.</p>
        ) : (
          <>
            <p>We couldn’t load this form right now.</p>
            <Button variant="link" onClick={() => void refetch()}>
              Try again
            </Button>
          </>
        )}
      </section>
    );

  return (
    <div className="builder-workspace city-editor cinema-entrance grid min-w-0 gap-3 p-3 md:grid-cols-[11rem_minmax(0,1fr)] min-[75rem]:min-h-[calc(100svh-4rem)] min-[75rem]:grid-cols-[clamp(12rem,15vw,14rem)_minmax(0,1fr)_clamp(18rem,24vw,22rem)]">
      <aside
        aria-label="Field palette"
        className="builder-palette rounded-xl border bg-card p-3 sm:p-4 2xl:p-5"
      >
        <h2 className="mb-5 text-xl font-bold tracking-tight 2xl:mb-6 2xl:text-2xl">Add a field</h2>
        <p className="builder-section-caption">Choose a question type to add it to your form.</p>
        <div className="grid grid-cols-2 gap-2 sm:grid-cols-3 md:grid-cols-1">
          {FIELD_TYPES.map((type, i) => {
            const { icon: Icon, tone } = icons[type];
            return (
              <Button
                key={type}
                ref={i === 0 ? firstPaletteItem : undefined}
                variant="outline"
                aria-label={"Add " + FIELD_TYPE_LABELS[type] + " field"}
                aria-disabled={busy || isLoading}
                onClick={(event) => {
                  if (!isLoading) select({ type }, event.currentTarget);
                }}
                className="h-auto min-h-11 min-w-0 justify-start gap-2 bg-card px-2 py-1 text-left text-sm xl:gap-3"
              >
                <span className={"grid size-8 shrink-0 place-items-center rounded-md " + tone}>
                  <Icon aria-hidden="true" />
                </span>
                <span className="whitespace-normal">{FIELD_TYPE_LABELS[type]}</span>
              </Button>
            );
          })}
        </div>
        {busy && (
          <p className="mt-4 text-xs text-muted-foreground">
            Save or cancel your changes before selecting another field.
          </p>
        )}
      </aside>

      <section
        aria-label="Form canvas"
        className="builder-canvas cinema-stage cinema-canvas relative min-w-0 rounded-xl border px-3 py-6 sm:px-6 min-[75rem]:pt-10 2xl:px-10"
      >
        <span
          aria-hidden="true"
          className="cinema-corner pointer-events-none absolute top-0 left-0 size-24 sm:size-36"
        />
        <div className="builder-document city-document relative mx-auto w-full min-w-0 max-w-[52rem] rounded-xl border bg-card px-4 py-6 sm:px-7 sm:py-8 xl:px-8">
          <h1 className="text-[clamp(1.65rem,3vw,2.75rem)] leading-tight font-bold tracking-tight [overflow-wrap:anywhere]">
            {form?.title ?? "Form builder"}
          </h1>
          {form?.description && (
            <p className="mt-2 text-sm text-muted-foreground [overflow-wrap:anywhere] sm:text-base 2xl:text-base">
              {form.description}
            </p>
          )}
          <div className="city-document-rule">
            {fields && !isLoading && (
              <span>
                {fields.length} {fields.length === 1 ? "field" : "fields"}
              </span>
            )}
            <span className="city-save-status" role="status">
              {status}
            </span>
          </div>
          <div className="grid gap-4 2xl:gap-5">
            {isLoading ? (
              <ForFormsLoading>Loading fields...</ForFormsLoading>
            ) : !fields?.length ? (
              <div className="grid justify-items-center gap-3 py-5 text-center">
                <ForFormsMascot className="h-auto w-24" />
                <p className="text-sm text-muted-foreground">
                  No fields yet. Add your first field from the palette.
                </p>
              </div>
            ) : (
              fields.map((field) => (
                <div
                  key={field.id}
                  className={
                    "relative min-w-0 rounded-lg border p-3 " +
                    (edited?.id === field.id ? "cinema-selected" : "border-transparent")
                  }
                >
                  {edited?.id === field.id && (
                    <WebThread className="pointer-events-none absolute -top-0.5 -left-0.5 size-5" />
                  )}
                  <div className="flex min-h-8 items-center justify-between gap-2">
                    <h2 className="min-w-0 text-sm font-semibold [overflow-wrap:anywhere] sm:text-base">
                      {field.label}
                      {field.isRequired && (
                        <span className="ml-1 text-destructive" aria-label="required">
                          *
                        </span>
                      )}
                    </h2>
                    <Button
                      variant={edited?.id === field.id ? "secondary" : "ghost"}
                      size="sm"
                      className="builder-edit-button min-h-8 shrink-0 px-2 2xl:text-sm"
                      aria-label={"Edit " + field.label}
                      aria-pressed={edited?.id === field.id}
                      aria-disabled={busy && edited?.id !== field.id}
                      onClick={(event) => select({ field }, event.currentTarget)}
                    >
                      <Pencil aria-hidden="true" /> Edit
                    </Button>
                  </div>
                  {field.description && (
                    <p className="text-sm text-muted-foreground [overflow-wrap:anywhere]">
                      {field.description}
                    </p>
                  )}
                  <QuestionPreview field={field} />
                </div>
              ))
            )}
          </div>
        </div>
      </section>

      {selection ? (
        <FieldInspector
          key={edited?.id ?? ("type" in selection ? selection.type : "")}
          title={edited ? "Edit field" : "Add field"}
          mobile={!desktop}
          defaultValues={
            edited
              ? {
                  label: edited.label,
                  type: edited.type,
                  description: edited.description ?? "",
                  placeholder: edited.placeholder ?? "",
                  isRequired: edited.isRequired,
                }
              : {
                  label: "",
                  type: "type" in selection ? selection.type : "TEXT",
                  description: "",
                  placeholder: "",
                  isRequired: false,
                }
          }
          onSubmit={save}
          onCancel={close}
          onBusyChange={onBusyChange}
          onCloseAutoFocus={(event) => {
            event.preventDefault();
            if (!deletion) requestAnimationFrame(focusOpener);
          }}
          onDelete={
            edited
              ? (button) => {
                  deleteOpener.current = button;
                  setDeleteError(false);
                  setDeletion(edited);
                }
              : undefined
          }
          submitLabel={edited ? "Save changes" : "Add field"}
        />
      ) : (
        <aside
          className="builder-inspector cinema-inspector hidden rounded-xl border bg-card p-5 min-[75rem]:block"
          data-saved={
            status === "Field changes saved." || status === "Field added." ? "" : undefined
          }
        >
          <h2 className="text-xl font-bold tracking-tight 2xl:text-[1.625rem]">Field settings</h2>
          <div className="builder-inspector-empty">
            <span className="builder-inspector-icon">
              <Pencil aria-hidden="true" />
            </span>
            <p>Select a question on the canvas to edit its settings.</p>
            <ul>
              <li>Change labels and helper text</li>
              <li>Set a field as required</li>
              <li>Adjust placeholder text</li>
            </ul>
          </div>
        </aside>
      )}

      <AlertDialog
        open={!!deletion}
        onOpenChange={(open) => {
          if (!open && !deleting) setDeletion(null);
        }}
      >
        <AlertDialogContent
          className="builder-overlay"
          onCloseAutoFocus={(event) => {
            event.preventDefault();
            requestAnimationFrame(() => {
              const button = deleteOpener.current;
              if (button?.isConnected) button.focus();
              else focusOpener();
            });
          }}
        >
          <AlertDialogHeader>
            <AlertDialogTitle>Delete field?</AlertDialogTitle>
            <AlertDialogDescription>
              This removes “{deletion?.label}” from the form.
            </AlertDialogDescription>
          </AlertDialogHeader>
          {deleteError && <FieldError>Unable to delete the field. Please retry.</FieldError>}
          <AlertDialogFooter>
            <AlertDialogCancel disabled={deleting}>Cancel</AlertDialogCancel>
            <Button variant="destructive" disabled={deleting} onClick={() => void remove()}>
              {deleting ? "Deleting..." : "Delete field"}
            </Button>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </div>
  );
}
