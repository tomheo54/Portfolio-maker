'use client';

import React, { useMemo, useState } from 'react';
import Link from 'next/link';
import { Check, FileText, Loader2, Sparkles, Upload } from 'lucide-react';
import type {
  RawDocxExtractionResult,
  SummarizeAssignmentsResponse,
} from '@/schema/docx-ingestion.schema';
import { BETA_TEMPLATE_CATALOG } from '@beta/core/catalog';
import {
  buildDocxExtractedPool,
  ingestDocxFiles,
  ingestSampleDocx,
  summarizeDocxExtractions,
  type BetaDocxIntakeMode,
} from '@beta/core/docx-adapter';
import { setSelectedBetaTemplateId } from '@beta/core/storage';
import { useBetaPortfolioStore } from '@beta/core/store';
import {
  saveBetaDraftWithSync,
  useBetaStudioHydration,
} from '../hooks/useBetaStudioHydration';
import { BetaNavHeader } from '../shared/BetaNavHeader';

interface FlattenedAssignment {
  globalIdx: number;
  extractionIdx: number;
  assignmentIdx: number;
  key: string;
  sourceDocxFileName: string;
  rawHeading: string;
  rawText: string;
  imageIds: string[];
}

export function BetaCreateWizard() {
  useBetaStudioHydration();

  const betaArchetype = useBetaPortfolioStore((state) => state.betaArchetype);
  const switchTemplatePreserveContent = useBetaPortfolioStore(
    (state) => state.switchTemplatePreserveContent,
  );
  const applyDocxSummary = useBetaPortfolioStore(
    (state) => state.applyDocxSummary,
  );

  const [step, setStep] = useState<1 | 2 | 3>(1);
  const [intakeMode, setIntakeMode] = useState<BetaDocxIntakeMode>('single');
  const [preserveTheme, setPreserveTheme] = useState(true);
  const [extractions, setExtractions] = useState<RawDocxExtractionResult[]>([]);
  const [selectedMap, setSelectedMap] = useState<Record<string, boolean>>({});

  const [studentName, setStudentName] = useState('');
  const [studentId, setStudentId] = useState('');
  const [studentClass, setStudentClass] = useState('');
  const [courseCode, setCourseCode] = useState('INF2501');
  const [courseName, setCourseName] = useState(
    'Nhập môn Công nghệ số và ứng dụng trí tuệ nhân tạo',
  );
  const [instructorName, setInstructorName] = useState('');
  const [institution, setInstitution] = useState('');

  const [ingesting, setIngesting] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);
  const [summaryResult, setSummaryResult] =
    useState<SummarizeAssignmentsResponse | null>(null);

  const flattenedAssignments = useMemo<FlattenedAssignment[]>(() => {
    const items: FlattenedAssignment[] = [];
    let globalIdx = 0;
    extractions.forEach((ext, extractionIdx) => {
      ext.detectedAssignments.forEach((item, assignmentIdx) => {
        items.push({
          globalIdx,
          extractionIdx,
          assignmentIdx,
          key: `${extractionIdx}:${assignmentIdx}`,
          sourceDocxFileName: item.sourceDocxFileName || ext.fileName,
          rawHeading: item.rawHeading,
          rawText: item.rawText,
          imageIds: item.imageIds ?? [],
        });
        globalIdx += 1;
      });
    });
    return items;
  }, [extractions]);

  function initSelections(nextExtractions: RawDocxExtractionResult[]) {
    const nextMap: Record<string, boolean> = {};
    nextExtractions.forEach((ext, extIdx) => {
      ext.detectedAssignments.forEach((_, assIdx) => {
        nextMap[`${extIdx}:${assIdx}`] = true;
      });
    });
    setSelectedMap(nextMap);
  }

  async function handleDocxFileChange(
    event: React.ChangeEvent<HTMLInputElement>,
  ) {
    const fileList = event.target.files;
    if (!fileList || fileList.length === 0) return;

    const files = Array.from(fileList);
    const invalid = files.find((f) => !/\.docx$/i.test(f.name));
    if (invalid) {
      setErrorMessage(
        `Tệp "${invalid.name}" không đúng định dạng .docx. Vui lòng chọn tệp Word (.docx).`,
      );
      return;
    }

    setIngesting(true);
    setErrorMessage(null);
    try {
      const results = await ingestDocxFiles(files, intakeMode);
      setExtractions(results);
      initSelections(results);
    } catch (err) {
      setErrorMessage(
        err instanceof Error
          ? err.message
          : 'Không thể trích xuất dữ liệu từ tệp .docx.',
      );
    } finally {
      setIngesting(false);
    }
  }

  async function handleUseSampleDocx() {
    setIngesting(true);
    setErrorMessage(null);
    try {
      const result = await ingestSampleDocx(intakeMode);
      const next = [result];
      setExtractions(next);
      initSelections(next);
    } catch (err) {
      setErrorMessage(
        err instanceof Error
          ? err.message
          : 'Không thể nạp tệp DOCX mẫu.',
      );
    } finally {
      setIngesting(false);
    }
  }

  async function handleImportSubmit() {
    setErrorMessage(null);

    if (extractions.length === 0) {
      setErrorMessage(
        'Vui lòng tải lên ít nhất một tệp .docx hoặc chọn DOCX mẫu trước khi phân tích.',
      );
      return;
    }

    const filteredExtractions: RawDocxExtractionResult[] = extractions
      .map((ext, extIdx) => {
        const chosen = ext.detectedAssignments.filter(
          (_, assIdx) => selectedMap[`${extIdx}:${assIdx}`] !== false,
        );
        if (chosen.length === 0) return null;
        const referencedImageIds = new Set(
          chosen.flatMap((item) => item.imageIds ?? []),
        );
        const filteredImages =
          referencedImageIds.size > 0
            ? ext.extractedImages.filter((img) => referencedImageIds.has(img.id))
            : ext.extractedImages;
        return {
          ...ext,
          detectedAssignments: chosen,
          extractedImages: filteredImages,
        };
      })
      .filter((item): item is RawDocxExtractionResult => item !== null);

    if (filteredExtractions.length === 0) {
      setErrorMessage('Vui lòng chọn ít nhất một bài tập để đưa vào Portfolio.');
      return;
    }

    setSubmitting(true);
    try {
      const cleanStudentName = studentName.trim();
      const summary = await summarizeDocxExtractions({
        extractions: filteredExtractions,
        studentProfile: {
          fullName: cleanStudentName || undefined,
          roleTitle: 'Sinh viên • Hồ sơ Bài tập v2',
        },
        imageMode: 'docx-extract',
        visualStyle: 'canva-pastel-graphic',
      });

      const docxImagesPool = buildDocxExtractedPool(filteredExtractions, summary);

      applyDocxSummary({
        summary,
        courseInfo: {
          studentName: cleanStudentName || summary.fullName || undefined,
          studentId: studentId.trim() || undefined,
          studentClass: studentClass.trim() || undefined,
          courseCode: courseCode.trim() || 'INF2501',
          courseName:
            courseName.trim() ||
            'Nhập môn Công nghệ số và ứng dụng trí tuệ nhân tạo',
          instructorName: instructorName.trim() || undefined,
          institution: institution.trim() || 'Trường Đại học',
        },
        imageMode: 'docx-extract',
        visualStyle: 'canva-pastel-graphic',
        applySuggestedTheme: !preserveTheme,
        docxImagesPool,
      });

      setSelectedBetaTemplateId(useBetaPortfolioStore.getState().betaArchetype);
      await saveBetaDraftWithSync();
      setSummaryResult(summary);
      setStep(3);
    } catch (err) {
      setErrorMessage(
        err instanceof Error
          ? err.message
          : 'Không thể tóm tắt nội dung bài tập. Vui lòng thử lại.',
      );
    } finally {
      setSubmitting(false);
    }
  }

  const activeTemplate = BETA_TEMPLATE_CATALOG.find(
    (t) => t.id === betaArchetype,
  );
  const displayStudentName =
    studentName.trim() || summaryResult?.fullName || 'Sinh viên';
  const importedAssignmentCount = summaryResult?.projects.length ?? 0;

  return (
    <div className="min-h-screen w-full max-w-full overflow-x-hidden bg-stone-50 text-stone-900">
      <BetaNavHeader
        activeRoute="create"
        subtitle="Trình hướng dẫn tạo Portfolio Bài tập (3 bước)"
      />

      <main
        data-testid="beta-create-main"
        className="mx-auto w-full max-w-6xl px-3 py-6 sm:px-6 sm:py-8"
      >
        <div
          data-testid="beta-create-wizard"
          className="rounded-3xl border border-stone-200 bg-white p-4 shadow-xs sm:p-6"
        >
          {/* Stepper Indicator */}
          <div className="mb-6 flex flex-wrap items-center justify-between gap-3 border-b border-stone-100 pb-4">
            <div className="flex flex-wrap items-center gap-2">
              {[
                { num: 1 as const, label: 'Bước 1: Chọn mẫu' },
                { num: 2 as const, label: 'Bước 2: Nạp DOCX & Học phần' },
                { num: 3 as const, label: 'Bước 3: Sẵn sàng Studio' },
              ].map((item) => {
                const isCurrent = step === item.num;
                const isDone = step > item.num;
                return (
                  <button
                    key={item.num}
                    type="button"
                    onClick={() => {
                      if (item.num <= step) setStep(item.num);
                    }}
                    className={`inline-flex items-center gap-1.5 rounded-full px-3.5 py-1.5 text-xs font-semibold transition ${
                      isCurrent
                        ? 'bg-stone-900 text-white'
                        : isDone
                          ? 'bg-amber-100 text-amber-900'
                          : 'bg-stone-100 text-stone-500'
                    }`}
                  >
                    {isDone && <Check className="h-3.5 w-3.5" />}
                    <span>{item.label}</span>
                  </button>
                );
              })}
            </div>

            <span className="rounded-full bg-stone-100 px-3 py-1 text-xs font-medium text-stone-600">
              Mẫu đang chọn: <strong>{activeTemplate?.name ?? betaArchetype}</strong>
            </span>
          </div>

          {errorMessage && (
            <div
              role="alert"
              className="mb-5 rounded-2xl border border-rose-200 bg-rose-50 px-4 py-3 text-xs font-medium text-rose-900 sm:text-sm"
            >
              {errorMessage}
            </div>
          )}

          {/* STEP 1: Template Pick */}
          {step === 1 && (
            <section data-testid="beta-create-step-1" className="space-y-5">
              <div className="flex flex-wrap items-center justify-between gap-3">
                <div>
                  <h1 className="font-heading text-xl font-bold text-stone-900">
                    Bước 1 — Chọn mẫu Portfolio cho học phần
                  </h1>
                  <p className="mt-1 text-sm text-stone-600">
                    Chọn một trong 25 giao diện (6 mẫu bài tập TopFolio v2 + 19 nền mẫu gốc).
                  </p>
                </div>
                <button
                  type="button"
                  data-testid="beta-create-next-step"
                  onClick={() => setStep(2)}
                  className="rounded-full bg-amber-800 px-5 py-2 text-xs font-semibold text-white transition hover:bg-amber-900 sm:text-sm"
                >
                  Tiếp tục →
                </button>
              </div>

              <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-3">
                {BETA_TEMPLATE_CATALOG.map((tpl) => {
                  const selected = betaArchetype === tpl.id;
                  return (
                    <button
                      key={tpl.id}
                      type="button"
                      data-testid={`beta-create-template-${tpl.id}`}
                      aria-pressed={selected}
                      onClick={() => switchTemplatePreserveContent(tpl.id)}
                      className={`flex flex-col justify-between rounded-2xl border p-4 text-left transition ${
                        selected
                          ? 'border-amber-700 bg-amber-50/60 ring-2 ring-amber-700/20'
                          : 'border-stone-200 bg-white hover:border-stone-300'
                      }`}
                    >
                      <div>
                        <div className="flex items-center justify-between gap-2">
                          <span className="inline-flex items-center gap-2 font-heading text-sm font-bold text-stone-900">
                            <span
                              className="h-2.5 w-2.5 shrink-0 rounded-full"
                              style={{ backgroundColor: tpl.accentHex }}
                            />
                            {tpl.name}
                          </span>
                          <span className="rounded-full bg-stone-100 px-2 py-0.5 text-[10px] font-semibold text-stone-600">
                            {tpl.isOriginalTemp ? 'Nền gốc' : 'TopFolio v2'}
                          </span>
                        </div>
                        <p className="mt-1 text-xs font-medium text-stone-600">
                          {tpl.subtitle}
                        </p>
                        <p className="mt-1.5 line-clamp-2 text-[11px] text-stone-500">
                          {tpl.description}
                        </p>
                      </div>
                      <div className="mt-3 flex flex-wrap gap-1">
                        {tpl.tags.slice(0, 3).map((tag) => (
                          <span
                            key={tag}
                            className="rounded-full bg-stone-100 px-2 py-0.5 text-[10px] text-stone-600"
                          >
                            {tag}
                          </span>
                        ))}
                      </div>
                    </button>
                  );
                })}
              </div>
            </section>
          )}

          {/* STEP 2: DOCX Intake & Course Metadata */}
          {step === 2 && (
            <section data-testid="beta-create-step-2" className="space-y-6">
              <div className="flex flex-wrap items-center justify-between gap-3">
                <div>
                  <h1 className="font-heading text-xl font-bold text-stone-900">
                    Bước 2 — Nạp bài tập (.docx) & Hồ sơ học phần
                  </h1>
                  <p className="mt-1 text-sm text-stone-600">
                    Tải lên 1 file tổng hợp nhiều bài hoặc nhiều file rời. Dữ liệu giao diện
                    đã chọn được bảo toàn.
                  </p>
                </div>
                <button
                  type="button"
                  data-testid="beta-create-prev-step"
                  onClick={() => setStep(1)}
                  className="rounded-full border border-stone-300 px-4 py-1.5 text-xs font-semibold text-stone-700 hover:bg-stone-100"
                >
                  ← Quay lại
                </button>
              </div>

              {/* Intake mode & Upload */}
              <div className="grid grid-cols-1 gap-5 lg:grid-cols-12">
                <div className="space-y-4 rounded-2xl border border-stone-200 bg-stone-50/70 p-4 lg:col-span-6">
                  <div className="flex flex-wrap gap-2">
                    <button
                      type="button"
                      data-testid="beta-create-intake-single"
                      aria-pressed={intakeMode === 'single'}
                      onClick={() => setIntakeMode('single')}
                      className={`rounded-full px-3.5 py-1.5 text-xs font-semibold transition ${
                        intakeMode === 'single'
                          ? 'bg-stone-900 text-white'
                          : 'border border-stone-300 bg-white text-stone-700'
                      }`}
                    >
                      1 file nhiều bài
                    </button>
                    <button
                      type="button"
                      data-testid="beta-create-intake-multiple"
                      aria-pressed={intakeMode === 'multiple'}
                      onClick={() => setIntakeMode('multiple')}
                      className={`rounded-full px-3.5 py-1.5 text-xs font-semibold transition ${
                        intakeMode === 'multiple'
                          ? 'bg-stone-900 text-white'
                          : 'border border-stone-300 bg-white text-stone-700'
                      }`}
                    >
                      Nhiều file .docx
                    </button>
                  </div>

                  <div className="rounded-xl border border-dashed border-stone-300 bg-white p-4">
                    <label className="flex cursor-pointer flex-col items-center gap-2 text-center">
                      <Upload className="h-5 w-5 text-amber-800" />
                      <span className="text-xs font-semibold text-stone-800">
                        {ingesting
                          ? 'Đang trích xuất nội dung DOCX...'
                          : 'Chọn tệp .docx từ máy tính'}
                      </span>
                      <input
                        type="file"
                        accept=".docx"
                        multiple
                        data-testid="beta-create-docx-input"
                        onChange={(e) => void handleDocxFileChange(e)}
                        className="mt-1 block w-full max-w-xs text-xs text-stone-600 file:mr-2 file:rounded-full file:border-0 file:bg-amber-100 file:px-3 file:py-1 file:text-xs file:font-semibold file:text-amber-900"
                      />
                    </label>
                    <div className="mt-3 flex flex-wrap items-center justify-between gap-2 border-t border-stone-100 pt-3">
                      <button
                        type="button"
                        data-testid="beta-create-use-sample-docx"
                        disabled={ingesting}
                        onClick={() => void handleUseSampleDocx()}
                        className="inline-flex items-center gap-1.5 rounded-full border border-amber-700/40 bg-amber-50 px-3 py-1.5 text-xs font-semibold text-amber-900 hover:bg-amber-100 disabled:opacity-50"
                      >
                        <FileText className="h-3.5 w-3.5" />
                        Dùng file DOCX mẫu
                      </button>

                      <label className="inline-flex cursor-pointer items-center gap-2 text-xs font-medium text-stone-700">
                        <input
                          type="checkbox"
                          data-testid="beta-create-preserve-theme"
                          checked={preserveTheme}
                          onChange={(e) => setPreserveTheme(e.target.checked)}
                          className="h-4 w-4 rounded border-stone-300 text-amber-800"
                        />
                        <span>Giữ nguyên mẫu & bảng màu đã chọn</span>
                      </label>
                    </div>
                  </div>

                  {flattenedAssignments.length > 0 && (
                    <div className="space-y-2">
                      <p className="text-xs font-bold uppercase tracking-wider text-stone-500">
                        Bài tập đã nhận diện ({flattenedAssignments.length})
                      </p>
                      <div className="max-h-64 space-y-2 overflow-y-auto pr-1">
                        {flattenedAssignments.map((item) => {
                          const checked = selectedMap[item.key] !== false;
                          return (
                            <label
                              key={item.key}
                              data-testid={`beta-create-detected-assignment-${item.globalIdx}`}
                              className="flex cursor-pointer items-start gap-2.5 rounded-xl border border-stone-200 bg-white p-3 text-xs transition hover:border-amber-700/40"
                            >
                              <input
                                type="checkbox"
                                checked={checked}
                                onChange={(e) =>
                                  setSelectedMap((prev) => ({
                                    ...prev,
                                    [item.key]: e.target.checked,
                                  }))
                                }
                                className="mt-0.5 h-4 w-4 shrink-0 rounded border-stone-300 text-amber-800"
                              />
                              <div className="min-w-0">
                                <p className="font-semibold text-stone-900">
                                  {item.rawHeading}
                                </p>
                                <p className="mt-0.5 truncate text-[11px] text-stone-500">
                                  Tệp nguồn: {item.sourceDocxFileName}
                                </p>
                              </div>
                            </label>
                          );
                        })}
                      </div>
                    </div>
                  )}
                </div>

                {/* Course & Student Metadata */}
                <div className="space-y-3 rounded-2xl border border-stone-200 bg-white p-4 lg:col-span-6">
                  <h2 className="font-heading text-sm font-bold text-stone-900">
                    Thông tin Sinh viên & Học phần
                  </h2>
                  <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
                    <label className="block text-xs">
                      <span className="font-semibold text-stone-700">Họ và tên</span>
                      <input
                        type="text"
                        data-testid="beta-create-student-name"
                        value={studentName}
                        onChange={(e) => setStudentName(e.target.value)}
                        placeholder="Ví dụ: Nguyễn Hoàng Nam"
                        className="mt-1 w-full rounded-xl border border-stone-200 px-3 py-2 text-xs focus:border-amber-700 focus:outline-none"
                      />
                    </label>
                    <label className="block text-xs">
                      <span className="font-semibold text-stone-700">MSSV</span>
                      <input
                        type="text"
                        data-testid="beta-create-student-id"
                        value={studentId}
                        onChange={(e) => setStudentId(e.target.value)}
                        placeholder="Ví dụ: 25014455"
                        className="mt-1 w-full rounded-xl border border-stone-200 px-3 py-2 text-xs focus:border-amber-700 focus:outline-none"
                      />
                    </label>
                    <label className="block text-xs">
                      <span className="font-semibold text-stone-700">Lớp / Khóa</span>
                      <input
                        type="text"
                        data-testid="beta-create-student-class"
                        value={studentClass}
                        onChange={(e) => setStudentClass(e.target.value)}
                        placeholder="Ví dụ: K19-DUOC01"
                        className="mt-1 w-full rounded-xl border border-stone-200 px-3 py-2 text-xs focus:border-amber-700 focus:outline-none"
                      />
                    </label>
                    <label className="block text-xs">
                      <span className="font-semibold text-stone-700">Mã học phần</span>
                      <input
                        type="text"
                        data-testid="beta-create-course-code"
                        value={courseCode}
                        onChange={(e) => setCourseCode(e.target.value)}
                        placeholder="INF2501"
                        className="mt-1 w-full rounded-xl border border-stone-200 px-3 py-2 text-xs focus:border-amber-700 focus:outline-none"
                      />
                    </label>
                  </div>
                  <label className="block text-xs">
                    <span className="font-semibold text-stone-700">Tên học phần</span>
                    <input
                      type="text"
                      data-testid="beta-create-course-name"
                      value={courseName}
                      onChange={(e) => setCourseName(e.target.value)}
                      className="mt-1 w-full rounded-xl border border-stone-200 px-3 py-2 text-xs focus:border-amber-700 focus:outline-none"
                    />
                  </label>
                  <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
                    <label className="block text-xs">
                      <span className="font-semibold text-stone-700">
                        Giảng viên hướng dẫn
                      </span>
                      <input
                        type="text"
                        data-testid="beta-create-instructor-name"
                        value={instructorName}
                        onChange={(e) => setInstructorName(e.target.value)}
                        placeholder="Ví dụ: PGS.TS. Lê Thị Lan"
                        className="mt-1 w-full rounded-xl border border-stone-200 px-3 py-2 text-xs focus:border-amber-700 focus:outline-none"
                      />
                    </label>
                    <label className="block text-xs">
                      <span className="font-semibold text-stone-700">
                        Trường / Đơn vị
                      </span>
                      <input
                        type="text"
                        data-testid="beta-create-institution"
                        value={institution}
                        onChange={(e) => setInstitution(e.target.value)}
                        placeholder="Ví dụ: Đại học Y Dược"
                        className="mt-1 w-full rounded-xl border border-stone-200 px-3 py-2 text-xs focus:border-amber-700 focus:outline-none"
                      />
                    </label>
                  </div>

                  <div className="pt-2">
                    <button
                      type="button"
                      data-testid="beta-create-import-submit"
                      disabled={submitting || ingesting}
                      onClick={() => void handleImportSubmit()}
                      className="inline-flex w-full items-center justify-center gap-2 rounded-full bg-amber-800 px-5 py-2.5 text-xs font-semibold text-white transition hover:bg-amber-900 disabled:opacity-50 sm:text-sm"
                    >
                      {submitting ? (
                        <>
                          <Loader2 className="h-4 w-4 animate-spin" />
                          <span>Đang phân tích & tạo Portfolio...</span>
                        </>
                      ) : (
                        <>
                          <Sparkles className="h-4 w-4" />
                          <span>Phân tích & Tạo Portfolio</span>
                        </>
                      )}
                    </button>
                  </div>
                </div>
              </div>
            </section>
          )}

          {/* STEP 3: Summary & Open Studio */}
          {step === 3 && (
            <section
              data-testid="beta-create-step-3"
              className="mx-auto max-w-2xl space-y-5 py-4 text-center"
            >
              <div className="mx-auto flex h-12 w-12 items-center justify-center rounded-full bg-emerald-100 text-emerald-700">
                <Check className="h-6 w-6" />
              </div>
              <h1 className="font-heading text-xl font-bold text-stone-900 sm:text-2xl">
                Hồ sơ Portfolio v2 đã sẵn sàng!
              </h1>
              <div
                data-testid="beta-create-summary-status"
                className="rounded-2xl border border-stone-200 bg-stone-50 p-4 text-sm text-stone-700"
              >
                <p>
                  Đã nạp và tóm tắt{' '}
                  <strong>{importedAssignmentCount} bài tập</strong> cho sinh viên{' '}
                  <strong>{displayStudentName}</strong> trên mẫu{' '}
                  <strong>{activeTemplate?.name ?? betaArchetype}</strong>.
                </p>
                <p className="mt-1 text-xs text-stone-500">
                  Bản nháp đã được lưu an toàn trong IndexedDB riêng của Portfolio v2.
                </p>
              </div>
              <div className="flex flex-wrap items-center justify-center gap-3">
                <Link
                  href="/beta/studio"
                  data-testid="beta-create-open-studio"
                  className="inline-flex items-center rounded-full bg-amber-800 px-6 py-2.5 text-sm font-semibold text-white transition hover:bg-amber-900"
                >
                  Mở trong Studio v2 →
                </Link>
                <Link
                  href="/beta/preview"
                  className="inline-flex items-center rounded-full border border-stone-300 px-5 py-2.5 text-sm font-semibold text-stone-700 hover:bg-stone-100"
                >
                  Xem thử trước
                </Link>
              </div>
            </section>
          )}
        </div>
      </main>
    </div>
  );
}
