"use client";
import { MagneticButton } from "~/components/magnetic-button";

import { useForm, type SubmitHandler } from "react-hook-form";

import { cn } from "~/lib/utils";

import { Field, FieldDescription, FieldError, FieldGroup, FieldLabel } from "~/components/ui/field";
import { Input } from "~/components/ui/input";
import { authDestination, useSession } from "~/hooks/api/auth";
import { ArrowRight } from "lucide-react";
import Link from "next/link";
import { useEffect, useState } from "react";
import { apiErrorCode } from "~/lib/api-error";
import { answerError } from "@repo/trpc/client";
import { trpc } from "~/trpc/client";

type SignupFormValues = {
  name: string;
  email: string;
  password: string;
  confirmPassword: string;
};

export function SignupForm({ className, ...props }: React.ComponentProps<"form">) {
  const { changeSession } = useSession();
  const client = trpc.useUtils().client;
  const [feedback, setFeedback] = useState("");
  const [destination, setDestination] = useState("/dashboard");
  useEffect(() => setDestination(authDestination()), []);

  const {
    register,
    handleSubmit,
    getValues,
    formState: { isSubmitting, errors },
  } = useForm<SignupFormValues>({
    defaultValues: {
      name: "",
      email: "",
      password: "",
      confirmPassword: "",
    },
  });

  const onSubmit: SubmitHandler<SignupFormValues> = async (values) => {
    setFeedback("");
    try {
      await changeSession(
        () =>
          client.auth.createUserWithEmailAndPassword.mutate({
            email: values.email,
            password: values.password,
            fullName: values.name,
          }),
        destination,
      );
    } catch (error) {
      const code = apiErrorCode(error);
      setFeedback(
        code === "CONFLICT"
          ? "An account could not be created with that email."
          : code === "BAD_REQUEST"
            ? "Check your name, email, and password."
            : "Unable to create your account. Please retry.",
      );
    }
  };

  return (
    <form
      className={cn("flex flex-col gap-6", className)}
      noValidate
      onSubmit={handleSubmit(onSubmit)}
      {...props}
    >
      <FieldGroup>
        <header className="city-form-heading">
          <h1>Create an account.</h1>
          <p>Start building your first form.</p>
        </header>
        <Field>
          <FieldLabel htmlFor="name">Full Name</FieldLabel>
          <Input
            id="name"
            className="min-h-11"
            type="text"
            autoComplete="name"
            aria-invalid={!!errors.name}
            aria-describedby={errors.name ? "signup-name-error" : undefined}
            placeholder="Your name"
            {...register("name", {
              required: "Enter your name.",
              maxLength: { value: 80, message: "Use 80 characters or fewer." },
            })}
          />
          <FieldError id="signup-name-error">{errors.name?.message}</FieldError>
        </Field>
        <Field>
          <FieldLabel htmlFor="email">Email</FieldLabel>
          <Input
            id="email"
            className="min-h-11"
            type="email"
            autoComplete="username"
            aria-invalid={!!errors.email}
            aria-describedby={
              errors.email ? "signup-email-hint signup-email-error" : "signup-email-hint"
            }
            placeholder="you@example.com"
            {...register("email", {
              required: "Enter your email address.",
              validate: (value) => answerError("EMAIL", value) ?? true,
              maxLength: { value: 255, message: "Use 255 characters or fewer." },
            })}
          />
          <FieldDescription id="signup-email-hint">
            We&apos;ll use this to contact you. We will not share your email with anyone else.
          </FieldDescription>
          <FieldError id="signup-email-error">{errors.email?.message}</FieldError>
        </Field>
        <Field>
          <FieldLabel htmlFor="password">Password</FieldLabel>
          <Input
            id="password"
            className="min-h-11"
            type="password"
            autoComplete="new-password"
            aria-invalid={!!errors.password}
            aria-describedby="signup-password-feedback"
            {...register("password", {
              required: "Enter a password.",
              minLength: { value: 8, message: "Use at least 8 characters." },
            })}
          />
          <FieldDescription id="signup-password-feedback">
            {errors.password ? (
              <span role="alert">{errors.password.message}</span>
            ) : (
              "Must be at least 8 characters long."
            )}
          </FieldDescription>
        </Field>
        <Field>
          <FieldLabel htmlFor="confirm-password">Confirm Password</FieldLabel>
          <Input
            id="confirm-password"
            className="min-h-11"
            type="password"
            autoComplete="new-password"
            aria-invalid={!!errors.confirmPassword}
            aria-describedby="confirm-password-feedback"
            {...register("confirmPassword", {
              required: "Confirm your password.",
              validate: (value) => value === getValues("password") || "Passwords do not match.",
            })}
          />
          <FieldDescription id="confirm-password-feedback">
            {errors.confirmPassword ? (
              <span role="alert">{errors.confirmPassword.message}</span>
            ) : (
              "Please confirm your password."
            )}
          </FieldDescription>
        </Field>
        {feedback && (
          <p role="alert" className="text-destructive">
            {feedback}
          </p>
        )}
        <Field>
          <MagneticButton type="submit" className="min-h-11" disabled={isSubmitting}>
            {isSubmitting ? "Creating account..." : "Create Account"}{" "}
            <ArrowRight aria-hidden="true" />
          </MagneticButton>
        </Field>
        <FieldDescription className="text-center">
          Already have an account?{" "}
          <Link href={"/login?next=" + encodeURIComponent(destination)}>Sign in</Link>
        </FieldDescription>
      </FieldGroup>
    </form>
  );
}
