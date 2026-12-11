import { db, eq, max, asc, and, exists } from "@repo/database";
import { formsTable } from "@repo/database/models/form";
import { formFieldsTable } from "@repo/database/models/form-field";
import {
  type CreateFieldInputType,
  createFieldInput,
  type UpdateFieldInputType,
  updateFieldInput,
  type DeleteFieldInputType,
  deleteFieldInput,
  type GetFieldsInputType,
  getFieldsInput,
} from "./model";

function toLabelKey(label: string): string {
  return label
    .toLowerCase()
    .trim()
    .replace(/[^a-z0-9]+/g, "_")
    .replace(/^_|_$/g, "");
}

class FormFieldService {
  private ownedField(fieldId: string, ownerId: string) {
    const parent = db
      .select({ id: formsTable.id })
      .from(formsTable)
      .where(and(eq(formsTable.id, formFieldsTable.formId), eq(formsTable.createdBy, ownerId)));
    return and(eq(formFieldsTable.id, fieldId), exists(parent));
  }

  private async getNextIndex(formId: string, tx: Pick<typeof db, "select">): Promise<string> {
    const result = await tx
      .select({ maxIndex: max(formFieldsTable.index) })
      .from(formFieldsTable)
      .where(eq(formFieldsTable.formId, formId));

    const current = result[0]?.maxIndex;
    const next = current ? parseFloat(current) + 1 : 1;
    return next.toFixed(2);
  }

  public async createField(payload: CreateFieldInputType, ownerId: string) {
    const { label, type, formId, description, placeholder, isRequired } =
      await createFieldInput.parseAsync(payload);

    return db.transaction(async (tx) => {
      const [parent] = await tx
        .select({ id: formsTable.id })
        .from(formsTable)
        .where(and(eq(formsTable.id, formId), eq(formsTable.createdBy, ownerId)))
        .for("update");
      if (!parent) return null;
      const labelKey = toLabelKey(label);
      const index = await this.getNextIndex(formId, tx);
      const [field] = await tx
        .insert(formFieldsTable)
        .values({ label, labelKey, type, formId, description, placeholder, isRequired, index })
        .returning({ id: formFieldsTable.id });
      if (!field) throw new Error("Could not create field");
      return { id: field.id, labelKey, index };
    });
  }

  public async updateField(payload: UpdateFieldInputType, ownerId: string) {
    const { fieldId, ...updates } = await updateFieldInput.parseAsync(payload);

    const patch: Partial<typeof formFieldsTable.$inferInsert> = {};
    if (updates.label !== undefined) patch.label = updates.label;
    if (updates.type !== undefined) patch.type = updates.type;
    if ("description" in updates) patch.description = updates.description ?? null;
    if ("placeholder" in updates) patch.placeholder = updates.placeholder ?? null;
    if (updates.isRequired !== undefined) patch.isRequired = updates.isRequired;

    if (Object.keys(patch).length === 0) throw new Error(`No fields provided to update`);

    const result = await db
      .update(formFieldsTable)
      .set(patch)
      .where(this.ownedField(fieldId, ownerId))
      .returning({ id: formFieldsTable.id });

    return result[0] ?? null;
  }

  public async getFields(payload: GetFieldsInputType) {
    const { formId } = await getFieldsInput.parseAsync(payload);

    return db
      .select({
        id: formFieldsTable.id,
        label: formFieldsTable.label,
        labelKey: formFieldsTable.labelKey,
        type: formFieldsTable.type,
        description: formFieldsTable.description,
        placeholder: formFieldsTable.placeholder,
        isRequired: formFieldsTable.isRequired,
        index: formFieldsTable.index,
      })
      .from(formFieldsTable)
      .where(eq(formFieldsTable.formId, formId))
      .orderBy(asc(formFieldsTable.index));
  }

  public async deleteField(payload: DeleteFieldInputType, ownerId: string) {
    const { fieldId } = await deleteFieldInput.parseAsync(payload);

    const result = await db
      .delete(formFieldsTable)
      .where(this.ownedField(fieldId, ownerId))
      .returning({ id: formFieldsTable.id });

    return result[0] ?? null;
  }
}

export default FormFieldService;
