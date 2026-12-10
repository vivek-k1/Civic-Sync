/**
 * Civic-Sync — Persona matrix.
 *
 * Courtroom pairs are domain-correct (workman vs management, not
 * prosecution vs defence for labour). Deliberation exposes 2–4 civic seats.
 */
import type { AgentPersona, CourtroomPair, CourtroomSide } from "@/lib/types";
import { courtroomPairFor } from "@/lib/forum";

export type { CourtroomPair };
export { courtroomPairFor };

export function sideLabel(side: CourtroomSide, pair: CourtroomPair): string {
  return side === "sideA" ? pair.sideA.label : pair.sideB.label;
}

/* ───────────────────── Mode B — deliberation persona matrix ───────────────── */

export const DELIBERATION_PERSONAS: AgentPersona[] = [
  {
    id: "student",
    label: "University Student",
    color: "statute",
    description: "Evaluates affordability, access, and long-term opportunity impact on young citizens.",
  },
  {
    id: "police_officer",
    label: "Police Officer",
    color: "prosecution",
    description: "Assesses enforceability, ground-level implementation load, and public-order effects.",
  },
  {
    id: "gig_worker",
    label: "Gig Worker",
    color: "bench",
    description: "Stress-tests income security, platform accountability, and social-protection gaps.",
  },
  {
    id: "tenant",
    label: "Urban Tenant",
    color: "defence",
    description: "Weighs housing security, rent burden, and landlord–tenant power asymmetry.",
  },
  {
    id: "compliance_expert",
    label: "Legal Compliance Expert",
    color: "titanium",
    description: "Maps obligations to existing statutes, flags conflicts, and scores regulatory friction.",
  },
  {
    id: "small_business",
    label: "Small Business Owner",
    color: "bench",
    description: "Quantifies compliance cost, licensing friction, and competitive distortion for MSMEs.",
  },
  {
    id: "senior_citizen",
    label: "Senior Citizen",
    color: "defence",
    description: "Examines accessibility, pension/welfare interactions, and digital-divide exclusion risk.",
  },
  {
    id: "environmental_advocate",
    label: "Environmental Advocate",
    color: "statute",
    description: "Audits ecological externalities, EIA compliance, and intergenerational equity.",
  },
];

export function personaById(id: string): AgentPersona | undefined {
  return DELIBERATION_PERSONAS.find((persona) => persona.id === id);
}
