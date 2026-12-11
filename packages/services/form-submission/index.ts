import { formsTable } from "@repo/database/models/form";
import { formFieldsTable } from "@repo/database/models/form-field";
import { answerError } from "./answers";
import { db, eq, desc } from "@repo/database";
import { formSubmissionTable } from "@repo/database/models/form-submission";
import {
  type SubmitFormInputType,
  submitFormInput,
  type GetFormSubmissionsInputType,
  getFormSubmissionsInput,
} from "./model";

class FormSubmissionService {
  public async submitForm(payload: SubmitFormInputType) {
    const { formId, values } = await submitFormInput.parseAsync(payload);

    return db.transaction(async (tx) => {
      const [form] = await tx
        .select({ id: formsTable.id })
        .from(formsTable)
        .where(eq(formsTable.id, formId))
        .for("share");
      if (!form) return { status: "missing" } as const;

      const fields = await tx
        .select({
          id: formFieldsTable.id,
          type: formFieldsTable.type,
          isRequired: formFieldsTable.isRequired,
        })
        .from(formFieldsTable)
        .where(eq(formFieldsTable.formId, form.id))
        .for("share");
      const byId = new Map(fields.map((field) => [field.id, field]));
      const answered = new Set<string>();
      const validated = [];
      for (const answer of values) {
        const field = byId.get(answer.formFieldId.toLowerCase());
        if (!field || answered.has(field.id) || answerError(field.type, answer.value)) {
          return { status: "invalid" } as const;
        }
        answered.add(field.id);
        validated.push({ formFieldId: field.id, value: answer.value });
      }
      if (fields.some((field) => field.isRequired && !answered.has(field.id))) {
        return { status: "invalid" } as const;
      }

      const [submission] = await tx
        .insert(formSubmissionTable)
        .values({ formId: form.id, values: validated })
        .returning({ id: formSubmissionTable.id });
      if (!submission) throw new Error("Could not save the submission.");
      return { status: "saved", id: submission.id } as const;
    });
  }

  public async getFormSubmissions(payload: GetFormSubmissionsInputType) {
    const { formId } = await getFormSubmissionsInput.parseAsync(payload);

    return await db
      .select({
        id: formSubmissionTable.id,
        values: formSubmissionTable.values,
        createdAt: formSubmissionTable.createdAt,
      })
      .from(formSubmissionTable)
      .where(eq(formSubmissionTable.formId, formId))
      .orderBy(desc(formSubmissionTable.createdAt));
  }
}

export default FormSubmissionService;
