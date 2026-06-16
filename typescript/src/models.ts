import { z } from "zod";

// Forma esperada de un brief de campana (Structured Outputs).
export const CampaignBrief = z.object({
  title: z.string(),
  objective: z.string(),
  audience: z.array(z.string()),
  tone: z.string(),
  channels: z.array(z.string()),
  next_steps: z.array(z.string()),
});

export type CampaignBrief = z.infer<typeof CampaignBrief>;
