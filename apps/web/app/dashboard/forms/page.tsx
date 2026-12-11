"use client";
import { MagneticButton } from "~/components/magnetic-button";

import { useState } from "react";
import { useForm, type SubmitHandler } from "react-hook-form";
import { useRouter } from "next/navigation";
import Link from "next/link";
import { ArrowUpRight, CalendarDays, FileText, Plus, Search } from "lucide-react";
import { AlloyEmblem, CityThreads } from "~/components/night-city";
import { ForFormsLoading, ForFormsSpider } from "~/components/forforms";
import { Button } from "~/components/ui/button";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogTrigger,
  DialogHeader,
  DialogTitle,
  DialogFooter,
} from "~/components/ui/dialog";
import { Field, FieldError, FieldGroup, FieldLabel } from "~/components/ui/field";
import { Input } from "~/components/ui/input";
import { Textarea } from "~/components/ui/textarea";

import { useCreateForm, useListForms } from "~/hooks/api/form";

type CreateFormValues = {
  title: string;
  description: string;
};

export default function FormsPage() {
  const router = useRouter();
  const [open, setOpen] = useState(false);
  const [query, setQuery] = useState("");
  const { createFormAsync } = useCreateForm();
  const { forms, isLoading, error: listError, refetch } = useListForms();
  const filteredForms = forms?.filter((form) => {
    const searchText = `${form.title} ${form.description ?? ""}`.toLocaleLowerCase();
    return searchText.includes(query.trim().toLocaleLowerCase());
  });

  const {
    register,
    handleSubmit,
    reset,
    setError,
    formState: { errors, isSubmitting },
  } = useForm<CreateFormValues>({
    defaultValues: { title: "", description: "" },
  });

  const onSubmit: SubmitHandler<CreateFormValues> = async (values) => {
    try {
      const created = await createFormAsync({
        title: values.title,
        description: values.description || undefined,
      });
      reset();
      setOpen(false);
      router.push("/dashboard/forms/" + created.id);
    } catch {
      setError("root.server", { message: "Unable to create the form. Please retry." });
    }
  };

  return (
    <Dialog
      open={open}
      onOpenChange={(next) => {
        setOpen(next);
        if (!next) reset();
      }}
    >
      <div className="forms-workspace cinema-entrance mx-auto grid w-full max-w-6xl gap-8 px-4 py-8 sm:px-8 sm:py-12">
        <section className="forms-welcome">
          <div className="forms-welcome-art" aria-hidden="true">
            <CityThreads />
            <AlloyEmblem />
            <ForFormsSpider className="right-10 top-8" />
          </div>
          <div className="forms-welcome-copy">
            <p className="forms-eyebrow">
              Your workspace <span>/</span> Forms
            </p>
            <h1>
              Make room for <em>good questions.</em>
            </h1>
            <p>Build a form, share it with anyone, and keep every response in one place.</p>
          </div>
          <DialogTrigger asChild>
            <MagneticButton className="forms-create-button min-h-11">
              <Plus aria-hidden="true" /> New form
            </MagneticButton>
          </DialogTrigger>
        </section>

        <section className="forms-library" aria-labelledby="forms-library-title">
          <div className="forms-library-heading">
            <div>
              <h2 id="forms-library-title">Your forms</h2>
              <p>Everything you’re collecting, all in one place.</p>
            </div>
            <div className="forms-count" aria-live="polite">
              <span>{forms?.length ?? 0}</span>
              <span>{forms?.length === 1 ? "form" : "forms"}</span>
            </div>
          </div>

          <div className="forms-search">
            <Search aria-hidden="true" />
            <label className="sr-only" htmlFor="forms-search-input">
              Search forms
            </label>
            <Input
              id="forms-search-input"
              type="search"
              placeholder="Search your forms"
              value={query}
              onChange={(event) => setQuery(event.target.value)}
            />
            {query && (
              <button type="button" onClick={() => setQuery("")} aria-label="Clear search">
                Clear
              </button>
            )}
          </div>

          {isLoading ? (
            <div className="forms-loading">
              <ForFormsLoading>Loading your forms...</ForFormsLoading>
            </div>
          ) : listError ? (
            <div className="forms-message">
              <p>We couldn’t load your forms right now.</p>
              <Button variant="link" onClick={() => void refetch()}>
                Try again
              </Button>
            </div>
          ) : !forms?.length ? (
            <section className="forms-empty">
              <div className="forms-empty-icon">
                <FileText aria-hidden="true" />
              </div>
              <p className="forms-eyebrow">Your next idea starts here</p>
              <h3>No forms yet</h3>
              <p>
                Create your first form and start gathering the answers that move things forward.
              </p>
              <DialogTrigger asChild>
                <Button className="mt-2 min-h-11">
                  <Plus aria-hidden="true" /> Create your first form
                </Button>
              </DialogTrigger>
            </section>
          ) : !filteredForms?.length ? (
            <section className="forms-empty forms-no-results">
              <div className="forms-empty-icon">
                <Search aria-hidden="true" />
              </div>
              <h3>No forms found</h3>
              <p>Try a different search or clear the search field.</p>
              <Button variant="outline" className="mt-2" onClick={() => setQuery("")}>
                Clear search
              </Button>
            </section>
          ) : (
            <ul aria-label="Forms" className="forms-grid">
              {filteredForms.map((form) => (
                <li key={form.id}>
                  <Link href={"/dashboard/forms/" + form.id} className="forms-card">
                    <div className="forms-card-top">
                      <span className="forms-card-icon">
                        <FileText aria-hidden="true" />
                      </span>
                      <ArrowUpRight aria-hidden="true" className="forms-card-arrow" />
                    </div>
                    <div className="forms-card-copy">
                      <h3>{form.title}</h3>
                      <p>{form.description || "A new space for thoughtful answers."}</p>
                    </div>
                    <div className="forms-card-meta">
                      {form.createdAt && (
                        <time dateTime={new Date(form.createdAt).toISOString()}>
                          <CalendarDays aria-hidden="true" />
                          Created{" "}
                          {new Date(form.createdAt).toLocaleDateString(undefined, {
                            month: "short",
                            day: "numeric",
                            year: "numeric",
                          })}
                        </time>
                      )}
                      <span>
                        Open form <ArrowUpRight aria-hidden="true" />
                      </span>
                    </div>
                  </Link>
                </li>
              ))}
            </ul>
          )}
        </section>

        <DialogContent className="forms-create-dialog">
          <DialogHeader>
            <DialogTitle>Create a new form</DialogTitle>
            <DialogDescription>Enter a title and an optional description.</DialogDescription>
          </DialogHeader>

          <form onSubmit={handleSubmit(onSubmit)}>
            <FieldGroup>
              <Field data-invalid={!!errors.title}>
                <FieldLabel htmlFor="title">Title</FieldLabel>
                <Input
                  id="title"
                  placeholder="e.g. Customer Feedback"
                  aria-invalid={!!errors.title}
                  aria-describedby={errors.title ? "form-title-error" : undefined}
                  {...register("title", {
                    required: "Enter a title.",
                    maxLength: { value: 55, message: "Use 55 characters or fewer." },
                  })}
                />
                <FieldError id="form-title-error">{errors.title?.message}</FieldError>
              </Field>
              <Field data-invalid={!!errors.description}>
                <FieldLabel htmlFor="description">Description</FieldLabel>
                <Textarea
                  id="description"
                  placeholder="What is this form for? (optional)"
                  aria-invalid={!!errors.description}
                  aria-describedby={errors.description ? "form-description-error" : undefined}
                  {...register("description", {
                    maxLength: { value: 300, message: "Use 300 characters or fewer." },
                  })}
                />
                <FieldError id="form-description-error">{errors.description?.message}</FieldError>
              </Field>
              <FieldError>{errors.root?.server?.message}</FieldError>
            </FieldGroup>

            <DialogFooter className="mt-4">
              <Button
                type="button"
                variant="outline"
                onClick={() => {
                  reset();
                  setOpen(false);
                }}
              >
                Cancel
              </Button>
              <Button type="submit" disabled={isSubmitting}>
                {isSubmitting ? "Creating..." : "Create Form"}
              </Button>
            </DialogFooter>
          </form>
        </DialogContent>
      </div>
    </Dialog>
  );
}
