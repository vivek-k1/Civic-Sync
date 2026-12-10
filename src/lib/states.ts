/**
 * Civic-Sync — Indian State / UT overlay for territorial retrieval.
 */

export interface IndianState {
  id: string;
  name: string;
  aliases: string[];
  highCourt: string;
}

export const INDIAN_STATES: IndianState[] = [
  {
    id: "maharashtra",
    name: "Maharashtra",
    aliases: ["pune", "mumbai", "bombay", "nagpur", "nashik", "thane", "aurangabad", "kolhapur"],
    highCourt: "Bombay High Court",
  },
  {
    id: "delhi",
    name: "Delhi",
    aliases: ["new delhi", "ncr", "dwarka", "saket"],
    highCourt: "Delhi High Court",
  },
  {
    id: "karnataka",
    name: "Karnataka",
    aliases: ["bengaluru", "bangalore", "mysore", "mysuru", "hubli"],
    highCourt: "Karnataka High Court",
  },
  {
    id: "tamil_nadu",
    name: "Tamil Nadu",
    aliases: ["chennai", "madras", "coimbatore", "madurai"],
    highCourt: "Madras High Court",
  },
  {
    id: "kerala",
    name: "Kerala",
    aliases: ["kochi", "ernakulam", "thiruvananthapuram", "trivandrum", "calicut", "kozhikode"],
    highCourt: "Kerala High Court",
  },
  {
    id: "west_bengal",
    name: "West Bengal",
    aliases: ["kolkata", "calcutta", "howrah"],
    highCourt: "Calcutta High Court",
  },
  {
    id: "uttar_pradesh",
    name: "Uttar Pradesh",
    aliases: ["lucknow", "noida", "kanpur", "varanasi", "prayagraj", "allahabad", "ghaziabad"],
    highCourt: "Allahabad High Court",
  },
  {
    id: "gujarat",
    name: "Gujarat",
    aliases: ["ahmedabad", "surat", "vadodara", "rajkot", "gandhinagar"],
    highCourt: "Gujarat High Court",
  },
  {
    id: "rajasthan",
    name: "Rajasthan",
    aliases: ["jaipur", "jodhpur", "udaipur", "kota"],
    highCourt: "Rajasthan High Court",
  },
  {
    id: "telangana",
    name: "Telangana",
    aliases: ["hyderabad", "secunderabad", "warangal"],
    highCourt: "Telangana High Court",
  },
  {
    id: "andhra_pradesh",
    name: "Andhra Pradesh",
    aliases: ["visakhapatnam", "vijayawada", "amaravati", "tirupati"],
    highCourt: "Andhra Pradesh High Court",
  },
  {
    id: "punjab",
    name: "Punjab",
    aliases: ["chandigarh", "ludhiana", "amritsar", "mohali"],
    highCourt: "Punjab and Haryana High Court",
  },
  {
    id: "haryana",
    name: "Haryana",
    aliases: ["gurgaon", "gurugram", "faridabad", "panipat"],
    highCourt: "Punjab and Haryana High Court",
  },
  {
    id: "madhya_pradesh",
    name: "Madhya Pradesh",
    aliases: ["bhopal", "indore", "gwalior", "jabalpur"],
    highCourt: "Madhya Pradesh High Court",
  },
  {
    id: "bihar",
    name: "Bihar",
    aliases: ["patna", "gaya", "muzaffarpur"],
    highCourt: "Patna High Court",
  },
];

export function inferFactsState(text: string): string | undefined {
  const hay = text.toLowerCase();
  for (const state of INDIAN_STATES) {
    if (hay.includes(state.name.toLowerCase())) return state.name;
    if (state.aliases.some((alias) => hay.includes(alias))) return state.name;
  }
  return undefined;
}

export function stateByName(name?: string | null): IndianState | undefined {
  if (!name) return undefined;
  const needle = name.toLowerCase();
  return INDIAN_STATES.find(
    (s) => s.name.toLowerCase() === needle || s.id === needle || s.aliases.includes(needle)
  );
}
