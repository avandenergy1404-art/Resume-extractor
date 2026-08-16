export interface ParseResult {
  fullName: string;
  mobile: string;
  email: string;
  city: string;
  lastDegree: string;
  university: string;
  major: string;
  currentJobTitle: string;
  totalExperienceYears: string;
  technicalSkills: string;
  englishLevel: string;
  lastCompany: string;
  allCompanies: string;
  linkedinLink: string;
  militaryStatus: string;
  birthDate: string;
  maritalStatus: string;
  specializedSoftware: string;
  certificates: string;
  softSkills: string;
  requestedSalary: string;
}

export interface ResumeData extends ParseResult {
  id: string;
  fileName: string;
  status: 'pending' | 'processing' | 'completed' | 'error';
  error?: string;
}
