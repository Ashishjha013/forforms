"use client";

import { useEffect, useState } from "react";
import { Controller, useForm, type SubmitHandler } from "react-hook-form";
import { Button } from "~/components/ui/button";
import { Checkbox } from "~/components/ui/checkbox";
import { DialogFooter } from "~/components/ui/dialog";
import { Field, FieldError, FieldGroup, FieldLabel } from "~/components/ui/field";
import { Input } from "~/components/ui/input";
import { Label } from "~/components/ui/label";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "~/components/ui/select";
import {
  Sheet,
  SheetContent,
  SheetDescription,
  SheetHeader,
  SheetTitle,
} from "~/components/ui/sheet";
import { Textarea } from "~/components/ui/textarea";

export const FIELD_TYPES = ["TEXT", "NUMBER", "EMAIL", "YES_NO", "PASSWORD"] as const;
export type FieldType = (typeof FIELD_TYPES)[number];

export const FIELD_TYPE_LABELS: Record<FieldType, string> = {
  TEXT: "Text",
  NUMBER: "Number",
  EMAIL: "Email",
  YES_NO: "Yes / No",
  PASSWORD: "Password",
};

export type FieldFormValues = {
  label: string;
  type: FieldType;
  description: string;
  placeholder: string;
  isRequired: boolean;
};

export function FieldInspector({
  onSubmit,
  defaultValues,
  onCancel,
  submitLabel,
  title,
  mobile,
  onDelete,
  onCloseAutoFocus,
  onBusyChange,
}: {
  onSubmit: SubmitHandler<FieldFormValues>;
  defaultValues: FieldFormValues;
  onCancel: () => void;
  submitLabel: string;
  title: string;
  mobile: boolean;
  onDelete?: (button: HTMLButtonElement) => void;
  onCloseAutoFocus: (event: Event) => void;
  onBusyChange: (dirty: boolean, submitting: boolean) => void;
}) {
  const [sheetOpen, setSheetOpen] = useState(true);
  const {
    register,
    handleSubmit,
    control,
    watch,
    setError,
    setFocus,
    formState: { errors, isDirty, isSubmitting },
  } = useForm<FieldFormValues>({ defaultValues });
  useEffect(() => {
    onBusyChange(isDirty, isSubmitting);
  }, [isDirty, isSubmitting, onBusyChange]);
  useEffect(() => {
    if (!mobile && sheetOpen) setFocus("label");
  }, [mobile, setFocus, sheetOpen]);

  function dismiss() {
    if (mobile) setSheetOpen(false);
    else onCancel();
  }

  const save: SubmitHandler<FieldFormValues> = async (values) => {
    try {
      await onSubmit(values);
      dismiss();
    } catch {
      setError("root.server", { message: "Unable to save the field. Please retry." });
    }
  };

  const type = watch("type");
  const hasPlaceholder = type !== "YES_NO";

  const content = (
    <form
      onSubmit={handleSubmit(save)}
      className="min-w-0 2xl:[&_[data-slot=field-label]]:text-base 2xl:[&_input]:h-12 2xl:[&_textarea]:min-h-22"
    >
      <FieldGroup className="gap-5 2xl:gap-6">
        <Field data-invalid={!!errors.label}>
          <FieldLabel htmlFor="label">Label</FieldLabel>
          <Input
            className="h-11"
            id="label"
            placeholder="e.g. Full Name"
            aria-invalid={!!errors.label}
            aria-describedby={errors.label ? "field-label-error" : undefined}
            {...register("label", {
              required: "Enter a field label.",
              maxLength: { value: 100, message: "Use 100 characters or fewer." },
            })}
          />
          <FieldError id="field-label-error">{errors.label?.message}</FieldError>
        </Field>

        <Field>
          <FieldLabel htmlFor="type">Type</FieldLabel>
          <Controller
            name="type"
            control={control}
            render={({ field }) => (
              <Select value={field.value} onValueChange={field.onChange}>
                <SelectTrigger id="type" className="min-h-11 w-full 2xl:min-h-12">
                  <SelectValue placeholder="Select type" />
                </SelectTrigger>
                <SelectContent className="builder-overlay">
                  {FIELD_TYPES.map((t) => (
                    <SelectItem key={t} value={t}>
                      {FIELD_TYPE_LABELS[t]}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            )}
          />
        </Field>

        <Field>
          <FieldLabel htmlFor="description">Description</FieldLabel>
          <Textarea
            className="min-h-20"
            id="description"
            placeholder="Helper text shown below the field (optional)"
            {...register("description")}
          />
        </Field>

        {hasPlaceholder && (
          <Field>
            <FieldLabel htmlFor="placeholder">Placeholder</FieldLabel>
            <Input
              className="h-11"
              id="placeholder"
              placeholder="e.g. Enter your name"
              {...register("placeholder")}
            />
          </Field>
        )}

        <div className="flex items-center gap-2">
          <Controller
            name="isRequired"
            control={control}
            render={({ field }) => (
              <Checkbox id="isRequired" checked={field.value} onCheckedChange={field.onChange} />
            )}
          />
          <Label htmlFor="isRequired" className="text-sm font-medium 2xl:text-base">
            Required field
          </Label>
        </div>
      </FieldGroup>

      <FieldError>{errors.root?.server?.message}</FieldError>
      {onDelete && (
        <div className="mt-7 border-t pt-4 2xl:mt-10">
          <Button
            type="button"
            variant="ghost"
            disabled={isSubmitting}
            className="px-0 text-destructive hover:bg-transparent hover:text-destructive"
            onClick={(event) => onDelete(event.currentTarget)}
          >
            Delete field
          </Button>
        </div>
      )}
      <DialogFooter className="mt-6 2xl:[&_button]:h-12">
        <Button type="button" variant="outline" disabled={isSubmitting} onClick={dismiss}>
          Cancel
        </Button>
        <Button type="submit" disabled={isSubmitting}>
          {isSubmitting ? "Saving..." : submitLabel}
        </Button>
      </DialogFooter>
    </form>
  );

  if (mobile) {
    return (
      <Sheet
        open={sheetOpen}
        onOpenChange={(open) => {
          if (!open && !isSubmitting) dismiss();
        }}
      >
        <SheetContent
          side="right"
          className="builder-overlay w-full max-w-[26rem] overflow-y-auto bg-card text-foreground p-6 pt-11"
          showCloseButton={!isSubmitting}
          onCloseAutoFocus={(event) => {
            if (!sheetOpen) onCancel();
            onCloseAutoFocus(event);
          }}
        >
          <SheetHeader className="p-0">
            <SheetTitle>{title}</SheetTitle>
            <SheetDescription>Set the label, type, and options for this field.</SheetDescription>
          </SheetHeader>
          {content}
        </SheetContent>
      </Sheet>
    );
  }

  return (
    <aside
      aria-label={title}
      className="builder-inspector cinema-inspector rounded-xl border bg-card p-5 xl:p-6"
    >
      <h2 className="mb-7 text-xl font-bold tracking-tight 2xl:mb-7 2xl:text-2xl">{title}</h2>
      {content}
    </aside>
  );
}
