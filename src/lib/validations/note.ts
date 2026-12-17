import { z } from "zod";
import { requiredText, uuid } from "./common";

export const noteSchema = z.object({
  client_id: uuid,
  content: requiredText(5000, "Note"),
});
export type NoteValues = z.output<typeof noteSchema>;
