import { GoogleGenAI, Type } from "@google/genai";
import { ParseResult } from "../types";

export async function parseResumeWithAI(text: string): Promise<ParseResult> {
  const apiKey = process.env.GEMINI_API_KEY;
  if (!apiKey) {
    throw new Error("GEMINI_API_KEY is not set");
  }

  const ai = new GoogleGenAI({ apiKey });
  
  const prompt = `Extract exactly these fields from the following resume text. 
IMPORTANT: Extract information accurately and return ALL values in PERSIAN (Farsi) language where applicable. If a field is not found, return an empty string.

Resume text:
${text}`;

  const response = await ai.models.generateContent({ 
    model: "gemini-3-flash-preview",
    contents: prompt,
    config: {
      responseMimeType: "application/json",
      responseSchema: {
        type: Type.OBJECT,
        properties: {
          fullName: { type: Type.STRING, description: "Full name (نام و نام خانوادگی)" },
          mobile: { type: Type.STRING, description: "Mobile number (شماره موبایل)" },
          email: { type: Type.STRING, description: "Email address (ایمیل)" },
          city: { type: Type.STRING, description: "City of residence (شهر محل سکونت)" },
          lastDegree: { type: Type.STRING, description: "Latest degree (آخرین مقطع تحصیلی)" },
          university: { type: Type.STRING, description: "University name (دانشگاه)" },
          major: { type: Type.STRING, description: "Field of study (رشته تحصیلی)" },
          currentJobTitle: { type: Type.STRING, description: "Current or last job title (عنوان شغلی فعلی/آخرین)" },
          totalExperienceYears: { type: Type.STRING, description: "Total work experience in years (مجموع سابقه کار به سال)" },
          technicalSkills: { type: Type.STRING, description: "Technical or Hard Skills (مهارت‌های فنی)" },
          englishLevel: { type: Type.STRING, description: "English proficiency level (سطح زبان انگلیسی)" },
          lastCompany: { type: Type.STRING, description: "Last company worked at (آخرین شرکت محل کار)" },
          allCompanies: { type: Type.STRING, description: "List of ALL companies mentioned in work experience history (تمام شرکت‌هایی که در آن‌ها فعالیت کرده است)" },
          linkedinLink: { type: Type.STRING, description: "LinkedIn profile URL (لینک پروفایل لینکدین)" },
          militaryStatus: { type: Type.STRING, description: "Military service status (وضعیت نظام وظیفه)" },
          birthDate: { type: Type.STRING, description: "Date of birth (تاریخ تولد)" },
          maritalStatus: { type: Type.STRING, description: "Marital status (وضعیت تاهل)" },
          specializedSoftware: { type: Type.STRING, description: "Specific software expertise (نرم‌افزارهای تخصصی)" },
          certificates: { type: Type.STRING, description: "Courses and Certifications (گواهینامه‌ها و دوره‌ها)" },
          softSkills: { type: Type.STRING, description: "Interpersonal or Soft Skills (مهارت‌های نرم)" },
          requestedSalary: { type: Type.STRING, description: "Desired salary if mentioned (حقوق درخواستی)" },
        },
        required: [
          "fullName", "mobile", "email", "city", "lastDegree", "university", "major", 
          "currentJobTitle", "totalExperienceYears", "technicalSkills", "englishLevel", 
          "lastCompany", "allCompanies", "linkedinLink", "militaryStatus", "birthDate", "maritalStatus", 
          "specializedSoftware", "certificates", "softSkills", "requestedSalary"
        ],
      }
    }
  });

  return JSON.parse(response.text || '{}') as ParseResult;
}
