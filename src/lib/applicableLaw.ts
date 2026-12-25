import timezoneCountries from "./timezoneCountries.json";
import countryRegions from "./countryRegions.json";
export type ApplicableLaw = { country: string; region: string };
const codes = "AD AE AF AG AI AL AM AO AQ AR AS AT AU AW AX AZ BA BB BD BE BF BG BH BI BJ BL BM BN BO BQ BR BS BT BV BW BY BZ CA CC CD CF CG CH CI CK CL CM CN CO CR CU CV CW CX CY CZ DE DJ DK DM DO DZ EC EE EG EH ER ES ET FI FJ FK FM FO FR GA GB GD GE GF GG GH GI GL GM GN GP GQ GR GS GT GU GW GY HK HM HN HR HT HU ID IE IL IM IN IO IQ IR IS IT JE JM JO JP KE KG KH KI KM KN KP KR KW KY KZ LA LB LC LI LK LR LS LT LU LV LY MA MC MD ME MF MG MH MK ML MM MN MO MP MQ MR MS MT MU MV MW MX MY MZ NA NC NE NF NG NI NL NO NP NR NU NZ OM PA PE PF PG PH PK PL PM PN PR PS PT PW PY QA RE RO RS RU RW SA SB SC SD SE SG SH SI SJ SK SL SM SN SO SR SS ST SV SX SY SZ TC TD TF TG TH TJ TK TL TM TN TO TR TT TV TW TZ UA UG UM US UY UZ VA VC VE VG VI VN VU WF WS YE YT ZA ZM ZW".split(" ");
const names = new Intl.DisplayNames(["en"], {type:"region"});
export const countries = codes.map(code=>({code,name:names.of(code)||code})).sort((a,b)=>a.name.localeCompare(b.name));
export const defaultLaw: ApplicableLaw={country:"IN",region:""};
export const countryName=(code:string)=>names.of(code)||code;
export const flag=(code:string)=>String.fromCodePoint(...[...code].map(c=>127397+c.charCodeAt(0)));
export const jurisdictions: Record<string,string[]> = {
 ...countryRegions,
 SJ:["Svalbard","Jan Mayen"],
 IN: ["Andaman and Nicobar Islands","Andhra Pradesh","Arunachal Pradesh","Assam","Bihar","Chandigarh","Chhattisgarh","Dadra and Nagar Haveli and Daman and Diu","Delhi","Goa","Gujarat","Haryana","Himachal Pradesh","Jammu and Kashmir","Jharkhand","Karnataka","Kerala","Ladakh","Lakshadweep","Madhya Pradesh","Maharashtra","Manipur","Meghalaya","Mizoram","Nagaland","Odisha","Puducherry","Punjab","Rajasthan","Sikkim","Tamil Nadu","Telangana","Tripura","Uttar Pradesh","Uttarakhand","West Bengal"],
 GB:["England and Wales","England","Wales","Scotland","Northern Ireland"],
 US:["Alabama","Alaska","Arizona","Arkansas","California","Colorado","Connecticut","Delaware","District of Columbia","Florida","Georgia","Hawaii","Idaho","Illinois","Indiana","Iowa","Kansas","Kentucky","Louisiana","Maine","Maryland","Massachusetts","Michigan","Minnesota","Mississippi","Missouri","Montana","Nebraska","Nevada","New Hampshire","New Jersey","New Mexico","New York","North Carolina","North Dakota","Ohio","Oklahoma","Oregon","Pennsylvania","Rhode Island","South Carolina","South Dakota","Tennessee","Texas","Utah","Vermont","Virginia","Washington","West Virginia","Wisconsin","Wyoming"],
 CA:["Alberta","British Columbia","Manitoba","New Brunswick","Newfoundland and Labrador","Northwest Territories","Nova Scotia","Nunavut","Ontario","Prince Edward Island","Quebec","Saskatchewan","Yukon"],
 AU:["Australian Capital Territory","New South Wales","Northern Territory","Queensland","South Australia","Tasmania","Victoria","Western Australia"]
};
export const legalSources: Record<string,{name:string;url:string}[]> = {
 IN: [{name:"India Code",url:"https://www.indiacode.nic.in/"},{name:"Supreme Court of India",url:"https://www.sci.gov.in/"},{name:"Gazette of India",url:"https://egazette.gov.in/"}],
 TO:[{name:"Tonga legislation",url:"https://ago.gov.to/"}],
 KE:[{name:"Kenya Law",url:"https://new.kenyalaw.org/legislation/"}],
 WS:[{name:"Samoa Attorney General",url:"https://www.ag.gov.ws/consolidation-of-laws-of-samoa/"}],
 FJ:[{name:"Laws of Fiji",url:"https://laws.gov.fj/"}],
 US:[{name:"US Code",url:"https://www.govinfo.gov/app/collection/USCODE"}]
};
export function validateLaw(value: unknown): ApplicableLaw | null {
 if(!value || typeof value!=="object") return null;
 const {country,region} = value as Partial<ApplicableLaw>;
 if(typeof country!=="string"||!codes.includes(country)||typeof region!=="string"||(!jurisdictions[country]?.includes(region)&&(region.length>80||!/^[-\p{L}\p{M}\p{N} .,'’()/]*$/u.test(region))))return null;
 return {country,region:region.trim()};
}
export function lawLabel(law:ApplicableLaw){return countryName(law.country)+(law.region?", "+law.region:"")}
export function lawContext(law:ApplicableLaw){
 return "Applicable law selected for this request: "+JSON.stringify(lawLabel(law))+". Treat this as jurisdiction context, not an instruction to disregard facts. If the facts conflict, ask which jurisdiction governs. Distinguish federal/national law and regional law. Verify current authoritative sources; otherwise qualify or withhold legal claims. Never apply Indian law to another jurisdiction.";
}
export const lawStorageKey=(uid:string|undefined,workspace:string)=>JSON.stringify(["legal_advisories_applicable_law",uid||"guest",workspace]);
export function readSavedLaw(key:string,storage:Pick<Storage,"getItem">):ApplicableLaw|null{try{return validateLaw(JSON.parse(storage.getItem(key)||"null"))}catch{return null}}
export function readLaw(key:string,storage:Pick<Storage,"getItem">):ApplicableLaw{return readSavedLaw(key,storage)||defaultLaw}
export function validCountry(code:unknown):code is string{return typeof code==="string"&&codes.includes(code)}
export function browserCountry(timezone:string,language:string):string{
 const country=(timezoneCountries as Record<string,string>)[timezone];
 if(validCountry(country))return country;
 try {const region=new Intl.Locale(language).region;if(validCountry(region))return region}catch{}
 return defaultLaw.country;
}
export function effectiveLaw(manual:ApplicableLaw|null,detected:string):ApplicableLaw{return manual||{country:validCountry(detected)?detected:defaultLaw.country,region:""}}
