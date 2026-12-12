import { CitationData } from '../components/CitationInspectorDrawer';

export const STATUTORY_DATABASE: Record<string, CitationData> = {
  'sec138_ni': {
    act: 'Negotiable Instruments Act, 1881',
    section: 'Section 138',
    title: 'Dishonour of cheque for insufficiency, etc., of funds in the account',
    summary: 'Imposes criminal liability when a cheque drawn for discharge of legally enforceable debt or liability is returned unpaid by the bank due to insufficient funds or exceeding arrangement.',
    keyIngredients: [
      'Cheque drawn on an active bank account for discharge of debt/liability.',
      'Cheque presented to the bank within its validity period (3 months).',
      'Cheque returned unpaid with bank memo (insufficient funds/refer to drawer).',
      'Statutory legal demand notice issued within 30 days of receiving bank memo.',
      'Drawer fails to make payment within 15 days of notice receipt.',
      'Criminal complaint filed before Judicial Magistrate within 1 month thereafter.',
    ],
    punishmentOrRemedy: 'Imprisonment up to 2 years, or fine up to twice the cheque amount, or both.',
    limitation: '30 days to send notice; 15 days for drawer to pay; 1 month to file complaint.',
    bailable: 'Bailable Offence',
    cognizable: 'Non-Cognizable (Private complaint before Magistrate)',
    landmarkCase: 'Dashrath Rupsingh Rathod v. State of Maharashtra (2014) & P. Mohanraj v. Shah Bros (2021)',
  },
  'sec318_bns': {
    act: 'Bharatiya Nyaya Sanhita, 2023',
    section: 'Section 318',
    title: 'Cheating and dishonestly inducing delivery of property',
    summary: 'Substitutes legacy IPC Section 415 & 420. Penalizes deceitful inducement leading a person to deliver property or consent to retain property, or to do an act causing harm in mind, body, or reputation.',
    keyIngredients: [
      'Fraudulent or dishonest inducement by the accused.',
      'Deception practiced from the very inception of transaction.',
      'Intentional delivery of property by victim based on false representation.',
      'Actual or potential damage or harm caused to victim.',
    ],
    punishmentOrRemedy: 'Imprisonment up to 7 years and fine (for aggravated cheating under Sec 318(4)).',
    limitation: '3 years from knowledge of commission (Sec 468 CrPC / Sec 514 BNSS).',
    bailable: 'Non-Bailable (for Sec 318(4))',
    cognizable: 'Cognizable',
    landmarkCase: 'Hridaya Ranjan Prasad Verma v. State of Bihar (IPC 420 principles preserved under BNS 318)',
  },
  'sec316_bns': {
    act: 'Bharatiya Nyaya Sanhita, 2023',
    section: 'Section 316',
    title: 'Criminal Breach of Trust (replaces IPC 405/406)',
    summary: 'Punishes dishonest misappropriation or conversion to personal use of any property entrusted to a person, or dishonestly using property in violation of legal contracts.',
    keyIngredients: [
      'Entrustment of property or dominion over property (e.g. security deposit, company funds).',
      'Dishonest misappropriation, conversion, or wrongful retention by entrusted party.',
      'Violation of legal direction, lease, or statutory trust.',
    ],
    punishmentOrRemedy: 'Imprisonment up to 5 years, or fine, or both.',
    limitation: '3 years under BNSS limitation schedule.',
    bailable: 'Non-Bailable',
    cognizable: 'Cognizable',
    landmarkCase: 'State of Gujarat v. Jaswantlal Nathalal (1968)',
  },
  'sec106_tpa': {
    act: 'Transfer of Property Act, 1882',
    section: 'Section 106',
    title: 'Duration of certain leases in absence of written contract & Notice to Terminate',
    summary: 'Governs termination of monthly residential and commercial tenancies. Requires a 15-day written notice expiring with the end of the tenancy month for residential leases.',
    keyIngredients: [
      'Written notice of termination delivered by post or personal service.',
      '15 days clear notice period for monthly tenancy (6 months for agricultural/manufacturing).',
      'Notice must be in writing signed by or on behalf of the landlord.',
    ],
    punishmentOrRemedy: 'Eviction suit and recovery of mesne profits upon non-compliance.',
    limitation: 'Notice valid anytime; eviction suit subject to 12 years limitation for possession.',
    bailable: 'Civil Remedy',
    cognizable: 'Civil Court / Rent Controller Jurisdiction',
    landmarkCase: 'M/s Jiwan Diesels & Electricals v. M/s Jasbir Singh (2010)',
  },
  'sec73_contract': {
    act: 'Indian Contract Act, 1872',
    section: 'Section 73',
    title: 'Compensation for loss or damage caused by breach of contract',
    summary: 'Entitles the injured party of a broken contract to receive compensation for any loss or damage naturally arising in usual course of things from such breach.',
    keyIngredients: [
      'Existence of a legally valid and binding agreement.',
      'Unjustified breach or non-performance by the defaulting party.',
      'Direct, non-remote financial loss or actual damages sustained.',
      'Duty of aggrieved party to mitigate losses where possible.',
    ],
    punishmentOrRemedy: 'Civil decree for damages and accrued interest.',
    limitation: '3 years from the date of breach (Article 55 Limitation Act, 1963).',
    bailable: 'Civil Remedy',
    cognizable: 'Commercial Court / Civil Court Jurisdiction',
    landmarkCase: 'Hadley v. Baxendale (1854) & Maula Bux v. Union of India (1969)',
  },
  'order37_cpc': {
    act: 'Code of Civil Procedure, 1908',
    section: 'Order XXXVII',
    title: 'Summary Procedure for Recovery of Liquidated Debt',
    summary: 'Fast-track judicial recovery procedure for bills of exchange, promissory notes, cheques, or written contracts where the sum sought is a fixed liquidated amount.',
    keyIngredients: [
      'Claim based on written contract, bill of exchange, promissory note, or enactment.',
      'Defendant must obtain leave to defend from the court within 10 days of summons.',
      'If defendant fails to show substantial defence, plaintiff gets immediate decree.',
    ],
    punishmentOrRemedy: 'Immediate executable money decree with statutory interest.',
    limitation: '3 years from the due date of debt.',
    bailable: 'Civil Summary Procedure',
    cognizable: 'Civil Court / High Court (Original Side)',
    landmarkCase: 'IDBI Trusteeship Services Ltd. v. Hubtown Ltd. (2017)',
  },
};

export function extractCitationsFromContent(text: string): CitationData[] {
  if (!text) return [];
  const found: CitationData[] = [];
  const lower = text.toLowerCase();

  if (lower.includes('138') && (lower.includes('ni act') || lower.includes('negotiable') || lower.includes('cheque'))) {
    found.push(STATUTORY_DATABASE['sec138_ni']);
  }
  if (lower.includes('318') || (lower.includes('cheating') && lower.includes('bns'))) {
    found.push(STATUTORY_DATABASE['sec318_bns']);
  }
  if (lower.includes('316') || (lower.includes('breach of trust') && lower.includes('bns'))) {
    found.push(STATUTORY_DATABASE['sec316_bns']);
  }
  if (lower.includes('106') || (lower.includes('notice') && lower.includes('transfer of property'))) {
    found.push(STATUTORY_DATABASE['sec106_tpa']);
  }
  if (lower.includes('73') || (lower.includes('breach') && lower.includes('contract act'))) {
    found.push(STATUTORY_DATABASE['sec73_contract']);
  }
  if (lower.includes('order 37') || lower.includes('summary suit')) {
    found.push(STATUTORY_DATABASE['order37_cpc']);
  }

  // Fallback generic citation if general statute mentioned
  if (found.length === 0 && (lower.includes('bns') || lower.includes('bharatiya nyaya'))) {
    found.push(STATUTORY_DATABASE['sec318_bns']);
  } else if (found.length === 0 && lower.includes('cheque')) {
    found.push(STATUTORY_DATABASE['sec138_ni']);
  }

  return found;
}
