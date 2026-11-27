import type { DateRole } from "./schema.ts";

export interface RuleSource {
  title: string;
  url: string;
  /** The exact sentence relied on. */
  quote: string;
}

export type ItemClass = "extinguisher" | "liferaft" | "hru" | "epirb" | "pyrotechnic" | "light";

export interface ItemRule {
  id: ItemClass;
  name: string;
  pscCode: string;
  pscTitle: string;
  /** Roles whose printed date is itself the date the item holds until. */
  directRoles: DateRole[];
  /** Present only where the quoted sentence states the interval. */
  fromLastService?: { months: number };
  dayFirst?: boolean;
  source: RuleSource;
}

const CFR_199_190 =
  "https://www.ecfr.gov/current/title-46/chapter-I/subchapter-W/part-199/subpart-C/section-199.190";

export const PSC_SOURCE = {
  title: "Paris MoU List of Deficiency Codes including Statutory Certificates, 1 July 2026",
  url: "https://parismou.org/download/2556/",
};

const SUBSEQUENT_SERVICING =
  "Within 12 months of each subsequent servicing, except when servicing is delayed until the next scheduled inspection of the vessel, provided the delay does not exceed 5 months.";

const BATTERY_EXPIRY =
  "Each battery clearly marked with an expiration date and used in an item of survival equipment must be replaced during the annual inspection if the expiration date has passed.";

export const RULES: Record<ItemClass, ItemRule> = {
  extinguisher: {
    id: "extinguisher",
    name: "Portable fire extinguisher",
    pscCode: "07110",
    pscTitle: "Fire fighting equipment and appliances",
    directRoles: ["next_service", "expiry"],
    fromLastService: { months: 12 },
    source: {
      title: "46 CFR 31.10-18(a)(1), tank vessels",
      url: "https://www.ecfr.gov/current/title-46/chapter-I/subchapter-D/part-31/subpart-31.10/section-31.10-18",
      quote:
        "Certification or licensing by a state or local jurisdiction as a fire extinguisher servicing agency will be accepted by the Coast Guard as meeting the personnel certification requirements of NFPA 10 for annual maintenance and recharging of extinguishers.",
    },
  },
  liferaft: {
    id: "liferaft",
    name: "Inflatable liferaft",
    pscCode: "11108",
    pscTitle: "Inflatable liferafts",
    directRoles: ["next_service", "expiry"],
    fromLastService: { months: 12 },
    source: { title: "46 CFR 199.190(g)(1)(ii)", url: CFR_199_190, quote: SUBSEQUENT_SERVICING },
  },
  hru: {
    id: "hru",
    name: "Hydrostatic release unit",
    pscCode: "11110",
    pscTitle: "Stowage and provision of liferafts",
    directRoles: ["next_service", "expiry"],
    fromLastService: { months: 12 },
    source: { title: "46 CFR 199.190(h)(2), units other than disposable", url: CFR_199_190, quote: SUBSEQUENT_SERVICING },
  },
  epirb: {
    id: "epirb",
    name: "EPIRB battery",
    pscCode: "05111",
    pscTitle: "Satellite EPIRB 406MHz",
    directRoles: ["expiry", "next_service"],
    source: { title: "46 CFR 199.190(f)(4)", url: CFR_199_190, quote: BATTERY_EXPIRY },
  },
  pyrotechnic: {
    id: "pyrotechnic",
    name: "Distress flare or smoke signal",
    pscCode: "11116",
    pscTitle: "Distress flares",
    directRoles: ["expiry"],
    source: {
      title: "46 CFR 199.190(f)(3)",
      url: CFR_199_190,
      quote:
        "Each item of survival equipment with an expiration date must be replaced during the annual inspection if the expiration date has passed.",
    },
  },
  light: {
    id: "light",
    name: "Lifebuoy or lifejacket light",
    pscCode: "11117",
    pscTitle: "Lifebuoys incl. provision and disposition",
    directRoles: ["expiry"],
    source: { title: "46 CFR 199.190(f)(4)", url: CFR_199_190, quote: BATTERY_EXPIRY },
  },
};

export const ITEM_CLASSES = Object.keys(RULES) as ItemClass[];

export const RULES_NOTICE =
  "Examples for a drill, drawn from public US regulation. Not regulatory advice. Your flag, class and maker instructions govern.";
