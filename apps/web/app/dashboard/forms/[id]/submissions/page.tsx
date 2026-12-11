"use client";
import { apiErrorCode } from "~/lib/api-error";

import { use } from "react";
import Link from "next/link";
import { ArrowUpRight, ClipboardList, MessageSquareText } from "lucide-react";
import { ForFormsLoading, ForFormsMascot } from "~/components/forforms";
import { Button } from "~/components/ui/button";
import { Skeleton } from "~/components/ui/skeleton";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "~/components/ui/table";
import { useGetFields, useGetFormSubmissions } from "~/hooks/api/form";

export default function SubmissionsPage({ params }: { params: Promise<{ id: string }> }) {
  const { id: formId } = use(params);

  const {
    fields,
    isLoading: fieldsLoading,
    error: fieldsError,
    refetch: refetchFields,
  } = useGetFields(formId);
  const {
    submissions,
    isLoading: submissionsLoading,
    error: submissionsError,
    refetch: refetchSubmissions,
  } = useGetFormSubmissions(formId);

  const isLoading = fieldsLoading || submissionsLoading;

  const sortedFields = [...(fields ?? [])].sort(
    (a, b) => parseFloat(a.index) - parseFloat(b.index),
  );

  const error = fieldsError ?? submissionsError;
  if (error)
    return (
      <section className="response-error">
        <p className="workspace-eyebrow">Form workspace / Responses</p>
        <h1>Responses unavailable</h1>
        {apiErrorCode(error) === "NOT_FOUND" ? (
          <p>This form may have been removed or is no longer available.</p>
        ) : (
          <>
            <p>We couldn’t load the responses right now.</p>
            <Button
              variant="link"
              onClick={() => void Promise.all([refetchFields(), refetchSubmissions()])}
            >
              Try again
            </Button>
          </>
        )}
      </section>
    );

  const answersFor = (submission: NonNullable<typeof submissions>[number]) =>
    new Map((submission.values ?? []).map(({ formFieldId, value }) => [formFieldId, value]));

  return (
    <div className="response-workspace cinema-entrance mx-auto grid w-full max-w-6xl gap-6 px-4 py-8 sm:px-8 sm:py-12">
      <header className="response-heading">
        <div>
          <p className="workspace-eyebrow">Form workspace / Responses</p>
          <h1>Responses</h1>
          <p>Every submission, organized around the questions you asked.</p>
        </div>
        <div className="response-summary">
          <div className="response-stat">
            <span className="response-stat-icon">
              <MessageSquareText aria-hidden="true" />
            </span>
            <span>
              <strong>{submissions?.length ?? 0}</strong>
              <span>Submissions</span>
            </span>
          </div>
          <div className="response-stat">
            <span className="response-stat-icon response-stat-icon-blue">
              <ClipboardList aria-hidden="true" />
            </span>
            <span>
              <strong>{sortedFields.length}</strong>
              <span>Questions</span>
            </span>
          </div>
        </div>
      </header>

      {isLoading && (
        <div className="response-loading">
          <ForFormsLoading>Loading responses...</ForFormsLoading>
        </div>
      )}

      {!isLoading && !submissions?.length ? (
        <section className="response-empty">
          <ForFormsMascot className="h-auto w-24" />
          <p className="workspace-eyebrow">The web is waiting</p>
          <h2>No responses yet</h2>
          <p>Responses will appear here after someone submits your form.</p>
          <Button asChild className="mt-2">
            <Link href={"/form/" + formId}>
              Open your public form <ArrowUpRight aria-hidden="true" />
            </Link>
          </Button>
        </section>
      ) : (
        <>
          <div className="response-mobile-list sm:hidden">
            {!isLoading && (
              <ul>
                {submissions?.map((submission) => {
                  const answers = answersFor(submission);
                  return (
                    <li key={submission.id} className="response-mobile-card">
                      <h2>
                        {submission.createdAt
                          ? new Date(submission.createdAt).toLocaleString()
                          : "Submission time unavailable"}
                      </h2>
                      <dl>
                        {sortedFields.map((field) => (
                          <div key={field.id}>
                            <dt>{field.label}</dt>
                            <dd>{answers.get(field.id) || "No answer"}</dd>
                          </div>
                        ))}
                      </dl>
                    </li>
                  );
                })}
              </ul>
            )}
          </div>
          <div className="response-table hidden sm:block">
            <Table scrollLabel="Submissions table">
              <TableHeader>
                <TableRow>
                  <TableHead className="w-40">Submitted At</TableHead>
                  {isLoading
                    ? Array.from({ length: 3 }).map((_, i) => (
                        <TableHead key={i}>
                          <Skeleton className="h-4 w-24" />
                        </TableHead>
                      ))
                    : sortedFields.map((field) => (
                        <TableHead key={field.id}>
                          {field.label}
                          {field.isRequired && <span className="text-destructive ml-0.5">*</span>}
                        </TableHead>
                      ))}
                </TableRow>
              </TableHeader>

              <TableBody>
                {isLoading
                  ? Array.from({ length: 4 }).map((_, i) => (
                      <TableRow key={i}>
                        <TableCell>
                          <Skeleton className="h-4 w-28" />
                        </TableCell>
                        {Array.from({ length: 3 }).map((_, j) => (
                          <TableCell key={j}>
                            <Skeleton className="h-4 w-32" />
                          </TableCell>
                        ))}
                      </TableRow>
                    ))
                  : submissions?.map((submission) => {
                      const valueMap = answersFor(submission);

                      return (
                        <TableRow key={submission.id}>
                          <TableCell className="text-muted-foreground text-sm whitespace-nowrap">
                            {submission.createdAt
                              ? new Date(submission.createdAt).toLocaleString()
                              : "—"}
                          </TableCell>
                          {sortedFields.map((field) => {
                            const val = valueMap.get(field.id);
                            return (
                              <TableCell
                                key={field.id}
                                className="min-w-32 max-w-sm whitespace-pre-wrap [overflow-wrap:anywhere]"
                              >
                                {val !== undefined && val !== "" ? (
                                  val
                                ) : (
                                  <span className="text-muted-foreground/50">—</span>
                                )}
                              </TableCell>
                            );
                          })}
                        </TableRow>
                      );
                    })}
              </TableBody>
            </Table>
          </div>
        </>
      )}
    </div>
  );
}
