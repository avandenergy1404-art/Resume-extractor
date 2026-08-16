import * as XLSX from 'xlsx';
import { ResumeData } from '../types';

export function exportToExcel(data: ResumeData[]) {
  const exportData = data
    .filter(item => item.status === 'completed')
    .map(item => ({
      'نام فایل': item.fileName,
      'نام و نام خانوادگی': item.fullName,
      'شماره موبایل': item.mobile,
      'ایمیل': item.email,
      'شهر محل سکونت': item.city,
      'آخرین مقطع تحصیلی': item.lastDegree,
      'دانشگاه': item.university,
      'رشته تحصیلی': item.major,
      'عنوان شغلی فعلی/آخرین': item.currentJobTitle,
      'مجموع سابقه کار (سال)': item.totalExperienceYears,
      'مهارت‌های فنی (Hard Skills)': item.technicalSkills,
      'سطح زبان انگلیسی': item.englishLevel,
      'آخرین شرکت محل کار': item.lastCompany,
      'همه شرکت هایی که در آنها فعالیت کرده': item.allCompanies,
      'لینک پروفایل لینکدین': item.linkedinLink,
      'وضعیت نظام وظیفه': item.militaryStatus,
      'تاریخ تولد': item.birthDate,
      'وضعیت تاهل': item.maritalStatus,
      'نرم‌افزارهای تخصصی': item.specializedSoftware,
      'گواهینامه‌ها و دوره‌ها': item.certificates,
      'مهارت‌های نرم (Soft Skills)': item.softSkills,
      'حقوق درخواستی': item.requestedSalary,
    }));

  const worksheet = XLSX.utils.json_to_sheet(exportData);
  const workbook = XLSX.utils.book_new();
  XLSX.utils.book_append_sheet(workbook, worksheet, "Resumes");

  // Fix RTL for Excel
  if (!workbook.Workbook) workbook.Workbook = {};
  if (!workbook.Workbook.Views) workbook.Workbook.Views = [];
  workbook.Workbook.Views[0] = { RTL: true };

  XLSX.writeFile(workbook, `Resume_Analysis_${new Date().toISOString().slice(0, 10)}.xlsx`);
}
