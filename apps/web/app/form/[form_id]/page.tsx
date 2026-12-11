"use client";

import { use, useState } from "react";
import { Controller, useForm, type UseFormReturn } from "react-hook-form";
import { answerError, isBlankAnswer, type RouterOutputs } from "@repo/trpc/client";
import { apiErrorCode } from "~/lib/api-error";
import {
  ForFormsBrand,
  ForFormsLoading,
  ForFormsMascot,
  ForFormsSpider,
} from "~/components/forforms";
import { CityThreads } from "~/components/night-city";
import { Button } from "~/components/ui/button";
import { Input } from "~/components/ui/input";
import { Label } from "~/components/ui/label";
import { RadioGroup, RadioGroupItem } from "~/components/ui/radio-group";
import {
  Field,
  FieldGroup,
  FieldLabel,
  FieldTitle,
  FieldDescription,
  FieldError,
} from "~/components/ui/field";
import { useGetForm, useSubmitForm } from "~/hooks/api/form";

type FormField = NonNullable<RouterOutputs["form"]["getForm"]>["fields"][number];
type Answers = Record<string, string>;

function FormFieldInput({
  field,
  register,
  control,
  errors,
}: {
  field: FormField;
  register: UseFormReturn<Answers>["register"];
  control: UseFormReturn<Answers>["control"];
  errors: UseFormReturn<Answers>["formState"]["errors"];
}) {
  const { id, type, label, isRequired } = field;
  const error = errors[id];
  const hintId = field.description ? id + "-hint" : undefined;
  const errorId = error ? id + "-error" : undefined;
  const describedBy = [hintId, errorId].filter(Boolean).join(" ") || undefined;
  const validate = (value: string) => {
    if (isBlankAnswer(value)) {
      return !isRequired || (type === "YES_NO" ? "Choose Yes or No." : "Enter an answer.");
    }
    return answerError(type, value) ?? true;
  };
  const title = (
    <>
      {label}
      {isRequired && (
        <span aria-hidden="true" className="ml-0.5 text-destructive">
          *
        </span>
      )}
    </>
  );
  const hint = field.description && (
    <FieldDescription id={hintId}>{field.description}</FieldDescription>
  );
  const inputType = {
    TEXT: "text",
    NUMBER: "number",
    EMAIL: "email",
    PASSWORD: "password",
  } as const;

  return (
    <Field data-invalid={!!error}>
      {type === "YES_NO" ? (
        <>
          <FieldTitle id={id + "-label"}>{title}</FieldTitle>
          {hint}
          <Controller
            name={id}
            control={control}
            defaultValue=""
            rules={{ validate }}
            render={({ field: radio }) => (
              <RadioGroup
                name={radio.name}
                value={radio.value}
                onBlur={radio.onBlur}
                onValueChange={radio.onChange}
                aria-labelledby={id + "-label"}
                aria-required={isRequired}
                aria-invalid={!!error}
                aria-describedby={describedBy}
                className="mt-1 flex flex-wrap gap-2"
              >
                <div className="flex min-h-11 items-center gap-2 rounded-lg border px-3 focus-within:border-ring">
                  <RadioGroupItem ref={radio.ref} value="yes" id={id + "-yes"} />
                  <Label className="min-h-11 cursor-pointer" htmlFor={id + "-yes"}>
                    Yes
                  </Label>
                </div>
                <div className="flex min-h-11 items-center gap-2 rounded-lg border px-3 focus-within:border-primary">
                  <RadioGroupItem value="no" id={id + "-no"} />
                  <Label className="min-h-11 cursor-pointer" htmlFor={id + "-no"}>
                    No
                  </Label>
                </div>
              </RadioGroup>
            )}
          />
        </>
      ) : (
        <>
          <FieldLabel htmlFor={id}>{title}</FieldLabel>
          {hint}
          <Input
            className="min-h-11"
            id={id}
            type={inputType[type]}
            step={type === "NUMBER" ? "any" : undefined}
            placeholder={field.placeholder ?? undefined}
            aria-required={isRequired}
            aria-invalid={!!error}
            aria-describedby={describedBy}
            {...register(id, { validate })}
          />
        </>
      )}
      {error && <FieldError id={errorId}>{error.message}</FieldError>}
    </Field>
  );
}

function PublicFormFrame({ children }: { children: React.ReactNode }) {
  return (
    <main className="public-form-stage cinema-entrance">
      <div className="public-form-web" aria-hidden="true">
        <CityThreads />
      </div>
      <div className="public-form-brand">
        <ForFormsBrand />
      </div>
      <div className="public-form-card">{children}</div>
      <footer className="public-form-footer">
        <span>Powered by</span>
        <ForFormsBrand />
      </footer>
    </main>
  );
}

export default function PublicFormPage({ params }: { params: Promise<{ form_id: string }> }) {
  const { form_id: formId } = use(params);
  const { form, isLoading, error: loadError, refetch } = useGetForm(formId);
  const { submitFormAsync, error: submitError } = useSubmitForm();
  const [submitted, setSubmitted] = useState(false);

  const {
    register,
    handleSubmit,
    control,
    setError,
    formState: { errors, isSubmitting },
  } = useForm<Answers>({ shouldUnregister: true });

  const onSubmit = async (data: Answers) => {
    if (!form) return;
    const values = form.fields.flatMap(({ id }) => {
      const value = data[id];
      return value === undefined || isBlankAnswer(value) ? [] : [{ formFieldId: id, value }];
    });
    if (values.length === 0) {
      setError("root.answers", { message: "Enter at least one answer." });
      return;
    }
    try {
      await submitFormAsync({ formId, values });
      setSubmitted(true);
    } catch {
      // The mutation state exposes the failure while preserving the answers.
    }
  };

  if (isLoading) {
    return (
      <PublicFormFrame>
        <ForFormsLoading>Loading form...</ForFormsLoading>
      </PublicFormFrame>
    );
  }

  if (loadError)
    return (
      <PublicFormFrame>
        <section className="public-form-message" role="alert">
          <h1>
            {apiErrorCode(loadError) === "NOT_FOUND"
              ? "Form unavailable"
              : "Couldn’t load your form"}
          </h1>
          <p>
            {apiErrorCode(loadError) === "NOT_FOUND"
              ? "This form may have been removed or is no longer available."
              : "Try again in a moment to continue."}
          </p>
          {apiErrorCode(loadError) !== "NOT_FOUND" && (
            <Button variant="outline" onClick={() => void refetch()}>
              Try again
            </Button>
          )}
        </section>
      </PublicFormFrame>
    );

  if (!form) {
    return (
      <PublicFormFrame>
        <div className="public-form-message">
          <h1>Form not found</h1>
          <p>This form doesn&apos;t exist or has been removed.</p>
        </div>
      </PublicFormFrame>
    );
  }

  if (submitted) {
    return (
      <PublicFormFrame>
        <div role="status" className="public-form-success">
          <ForFormsSpider className="right-12 bottom-5" />
          <ForFormsMascot className="h-auto w-24" />
          <h1 className="text-2xl font-bold tracking-tight">Thanks for submitting!</h1>
          <p className="text-sm text-muted-foreground">Your response has been recorded.</p>
        </div>
      </PublicFormFrame>
    );
  }

  const sortedFields = [...(form.fields ?? [])].sort(
    (a, b) => parseFloat(a.index) - parseFloat(b.index),
  );

  return (
    <PublicFormFrame>
      <div className="public-form-heading">
        <p className="workspace-eyebrow">A few quick questions</p>
        <h1>{form.title}</h1>
        {form.description && <p>{form.description}</p>}
      </div>

      <form onSubmit={handleSubmit(onSubmit)}>
        <FieldGroup>
          {sortedFields.length === 0 ? (
            <p className="text-sm text-muted-foreground">This form has no fields yet.</p>
          ) : (
            sortedFields.map((field) => (
              <FormFieldInput
                key={field.id}
                field={field}
                register={register}
                control={control}
                errors={errors}
              />
            ))
          )}
        </FieldGroup>

        {errors.root?.answers && <FieldError>{errors.root.answers.message}</FieldError>}
        {submitError && (
          <p role="alert" className="text-destructive">
            {apiErrorCode(submitError) === "BAD_REQUEST"
              ? "Check your answers against the current form."
              : apiErrorCode(submitError) === "NOT_FOUND"
                ? "This form is no longer available."
                : "Unable to submit your response. Please retry."}
          </p>
        )}
        {apiErrorCode(submitError) === "BAD_REQUEST" && (
          <Button type="button" variant="link" onClick={() => void refetch()}>
            Refresh questions
          </Button>
        )}
        {sortedFields.length > 0 && (
          <Button type="submit" className="mt-8 min-h-11 w-full" disabled={isSubmitting}>
            {isSubmitting ? "Submitting..." : "Submit"}
          </Button>
        )}
      </form>
    </PublicFormFrame>
  );
}
