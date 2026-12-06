'use client';

import React, { useCallback, useEffect, useRef, useState } from 'react';
import { Crosshair, Sparkles } from 'lucide-react';
import type { MotionValue } from 'motion-dom';
import {
  useMotionValueEvent,
  useScroll,
  useTransform,
} from 'motion/react';
import * as m from 'motion/react-m';
import type { ProjectItem } from '@/schema/portfolio.schema';
import { MotionPreferenceProvider } from '@/components/motion/MotionPreferenceProvider';

const ARCHIVE_START = 0.14;
const ARCHIVE_END = 0.76;
const PROCESS_START = 0.76;

const processStages = [
  {
    label: 'Discovery',
    title: 'Hiểu đúng vấn đề',
    description: 'Nghiên cứu mục tiêu, bối cảnh và nhu cầu thực tế.',
  },
  {
    label: 'Logic',
    title: 'Tổ chức thành hệ thống',
    description: 'Kết nối dữ liệu, nội dung và luồng trải nghiệm.',
  },
  {
    label: 'Prototype',
    title: 'Thử nghiệm ý tưởng',
    description: 'Biến giả thuyết thành giải pháp có thể kiểm chứng.',
  },
  {
    label: 'Scale',
    title: 'Đo lường để phát triển',
    description: 'Tối ưu sản phẩm theo phản hồi và kết quả.',
  },
];

interface FolioFlowScrollStageProps {
  projects: ProjectItem[];
  cobalt: string;
  cream: string;
  motionPaused: boolean;
  onActiveProjectChange: (index: number) => void;
}

interface ProjectCardContentProps {
  project: ProjectItem;
  index: number;
}

function ProjectCardContent({ project, index }: ProjectCardContentProps) {
  return (
    <div className="ff-card-copy">
      <div className="ff-card-meta">
        <span>
          FOLIO / {String(index + 1).padStart(2, '0')}
          {project.category ? ` · ${project.category}` : ''}
        </span>
      </div>
      <h3>{project.title}</h3>
      <p>{project.summary}</p>
      <div className="ff-card-tags">
        {(project.tags ?? []).slice(0, 2).map((tag, tagIndex) => (
          <span key={`${tag}-${tagIndex}`}>#{tag}</span>
        ))}
      </div>
    </div>
  );
}

function FolioFlowStaticProjectCard({ project, index }: ProjectCardContentProps) {
  return (
    <article
      data-project-card="true"
      data-project-id={project.id}
      data-project-index={index}
      className="ff-project-static-card"
    >
      <ProjectCardContent project={project} index={index} />
    </article>
  );
}

function FolioFlowAnimatedProjectCard({
  progress,
  project,
  index,
  count,
  isActive,
}: ProjectCardContentProps & {
  progress: ReturnType<typeof useScroll>['scrollYProgress'];
  count: number;
  isActive: boolean;
}) {
  const step = (ARCHIVE_END - ARCHIVE_START) / Math.max(count, 1);
  const start = ARCHIVE_START + step * index;
  const cardProgress = useTransform(progress, [start, start + step], [0, 1]);
  const opacity = useTransform(
    cardProgress,
    [0, 0.12, 0.88, 1],
    [0, 1, 1, 0.16],
  );
  const scale = useTransform(cardProgress, [0, 0.12, 0.88, 1], [0.86, 1, 1, 0.86]);
  const y = useTransform(cardProgress, [0, 0.12, 0.88, 1], [115, 0, -16, -100]);
  const rotateX = useTransform(cardProgress, [0, 0.12, 0.88, 1], [16, 0, 0, -14]);

  return (
    <m.article
      data-project-card="true"
      data-project-id={project.id}
      data-project-index={index}
      aria-hidden={!isActive}
      className="ff-project-stack-card"
      style={{ opacity, scale, y, rotateX, zIndex: index + 1 }}
    >
      <ProjectCardContent project={project} index={index} />
    </m.article>
  );
}

function FolioFlowProcessClock({
  activeStep,
  handRotation,
}: {
  activeStep: number;
  handRotation?: MotionValue<number>;
}) {
  const activeStage = processStages[activeStep] ?? processStages[0];

  return (
    <div className="ff-process-clock" aria-label="Bốn giai đoạn trong quy trình">
      <div className="ff-clock-orbit ff-clock-orbit-outer" aria-hidden="true" />
      <div className="ff-clock-orbit ff-clock-orbit-inner" aria-hidden="true" />
      <div className="ff-clock-ticks" aria-hidden="true">
        {processStages.map((stage, index) => (
          <span
            key={stage.label}
            className={index === activeStep ? 'is-active' : undefined}
            style={{ transform: `rotate(${index * 90}deg) translateY(-165px)` }}
          />
        ))}
      </div>
      <m.div
        className="ff-clock-hand"
        aria-hidden="true"
        style={handRotation ? { rotate: handRotation } : undefined}
      />
      <span className="ff-clock-center" aria-hidden="true" />

      {processStages.map((stage, index) => (
        <div
          key={stage.label}
          className={`ff-clock-label ff-clock-label-${index + 1} ${
            index === activeStep ? 'is-active' : ''
          }`}
          aria-current={index === activeStep ? 'step' : undefined}
        >
          <span>{stage.label}</span>
        </div>
      ))}

      <div className="ff-clock-caption" aria-live="polite">
        <span className="ff-clock-index">
          {String(activeStep + 1).padStart(2, '0')} / 04
        </span>
        <h3>{activeStage.title}</h3>
        <p>{activeStage.description}</p>
      </div>
    </div>
  );
}

function FolioFlowMotionScene({
  trackRef,
  scrollContainerRef,
  projects,
  cobalt,
  cream,
  activeProjectIndex,
  onActiveProjectChange,
}: FolioFlowScrollStageProps & {
  trackRef: React.RefObject<HTMLDivElement | null>;
  scrollContainerRef?: React.RefObject<HTMLElement | null>;
  activeProjectIndex: number;
}) {
  const { scrollYProgress } = useScroll({
    ...(scrollContainerRef ? { container: scrollContainerRef } : {}),
    target: trackRef,
    offset: ['start start', 'end end'],
  });
  const introOpacity = useTransform(scrollYProgress, [0, 0.1, 0.17], [1, 1, 0]);
  const introY = useTransform(scrollYProgress, [0.1, 0.17], [0, -24]);
  const archiveOpacity = useTransform(
    scrollYProgress,
    [0.1, 0.14, 0.73, 0.78],
    [0, 1, 1, 0],
  );
  const clockOpacity = useTransform(
    scrollYProgress,
    [0.7, 0.78, 0.85, 1],
    [0, 0, 1, 1],
  );
  const clockY = useTransform(scrollYProgress, [0.76, 0.85], [35, 0]);
  const stageBackground = useTransform(
    scrollYProgress,
    [0.72, 0.82],
    [cobalt, cream],
  );
  const stageForeground = useTransform(
    scrollYProgress,
    [0.72, 0.82],
    [cream, cobalt],
  );
  const handRotation = useTransform(scrollYProgress, [PROCESS_START, 1], [0, 360]);
  const [activeStep, setActiveStep] = useState(0);
  const count = projects.length;

  useMotionValueEvent(scrollYProgress, 'change', (progress) => {
    if (count === 0 || progress < ARCHIVE_START) return;
    if (progress < ARCHIVE_END) {
      const progressInArchive =
        (progress - ARCHIVE_START) / (ARCHIVE_END - ARCHIVE_START);
      const nextProject = Math.min(
        count - 1,
        Math.floor(progressInArchive * count),
      );
      onActiveProjectChange(nextProject);
      return;
    }

    onActiveProjectChange(count - 1);
    const nextStep = Math.min(
      processStages.length - 1,
      Math.floor(
        ((progress - PROCESS_START) / (1 - PROCESS_START)) *
          processStages.length,
      ),
    );
    setActiveStep(nextStep);
  });

  return (
    <m.div
      className="ff-tun-sticky"
      style={{ backgroundColor: stageBackground, color: stageForeground }}
    >
      <m.div
        className="ff-tun-intro"
        style={{ opacity: introOpacity, y: introY }}
      >
        <span className="ff-tun-eyebrow">
          <Sparkles aria-hidden="true" size={13} strokeWidth={1.5} />
          {String(count).padStart(2, '0')} TÁC PHẨM · ARCHIVE
        </span>
        <h2 className="ff-tun-title">Kho lưu trữ tác phẩm</h2>
        <p>Ý tưởng, thử nghiệm và những điều được tạo nên qua từng dự án.</p>
        <span className="ff-tun-scroll-cue">CUỘN ĐỂ KHÁM PHÁ ↓</span>
      </m.div>

      <m.div className="ff-tun-stack" style={{ opacity: archiveOpacity }}>
        <div className="ff-stack-orbit ff-stack-orbit-one" aria-hidden="true" />
        <div className="ff-stack-orbit ff-stack-orbit-two" aria-hidden="true" />
        <div className="ff-stack-crosshair" aria-hidden="true">
          <Crosshair size={24} strokeWidth={1} />
        </div>
        <div className="ff-stack-cards">
          {projects.map((project, index) => (
            <FolioFlowAnimatedProjectCard
              key={project.id}
              project={project}
              index={index}
              count={count}
              progress={scrollYProgress}
              isActive={activeProjectIndex === index}
            />
          ))}
        </div>
      </m.div>

      <m.div
        className="ff-tun-process"
        data-process-step={processStages[activeStep]?.label}
        style={{ opacity: clockOpacity, y: clockY }}
      >
        <span className="ff-tun-eyebrow">METHOD / 04 PHASES</span>
        <h2>Chuẩn xác trên từng nhịp đồng hồ</h2>
        <FolioFlowProcessClock
          activeStep={activeStep}
          handRotation={handRotation}
        />
      </m.div>

      <div className="ff-tun-counter" aria-live="polite">
        <span>{String(Math.min(activeProjectIndex + 1, Math.max(count, 1))).padStart(2, '0')}</span>
        <span className="ff-counter-divider"> / </span>
        <span>{String(count).padStart(2, '0')}</span>
      </div>
      <span className="ff-tun-marker" aria-hidden="true">+</span>
    </m.div>
  );
}

function FolioFlowStaticScene({
  projects,
  cobalt,
  cream,
}: FolioFlowScrollStageProps) {
  return (
    <div className="ff-tun-static" style={{ backgroundColor: cobalt, color: cream }}>
      <header className="ff-static-archive-heading">
        <span className="ff-tun-eyebrow">
          {String(projects.length).padStart(2, '0')} TÁC PHẨM · ARCHIVE
        </span>
        <h2 className="ff-tun-title">Kho lưu trữ tác phẩm</h2>
        <p>Ý tưởng, thử nghiệm và những điều được tạo nên qua từng dự án.</p>
      </header>
      <div className="ff-static-project-list">
        {projects.map((project, index) => (
          <FolioFlowStaticProjectCard
            key={project.id}
            project={project}
            index={index}
          />
        ))}
      </div>
      <section className="ff-static-process">
        <span className="ff-tun-eyebrow">METHOD / 04 PHASES</span>
        <h2>Chuẩn xác trên từng nhịp đồng hồ</h2>
        <FolioFlowProcessClock activeStep={0} />
      </section>
    </div>
  );
}

function findScrollableAncestor(element: HTMLElement): HTMLElement | null {
  for (
    let parent = element.parentElement;
    parent && parent !== document.body;
    parent = parent.parentElement
  ) {
    const overflowY = getComputedStyle(parent).overflowY;
    if (
      (overflowY === 'auto' || overflowY === 'scroll') &&
      parent.scrollHeight > parent.clientHeight
    ) {
      return parent;
    }
  }
  return null;
}

export function FolioFlowScrollStage(props: FolioFlowScrollStageProps) {
  const trackRef = useRef<HTMLDivElement | null>(null);
  const scrollContainerRef = useRef<HTMLElement | null>(null);
  const [staticLayout, setStaticLayout] = useState(false);
  const [activeProjectIndex, setActiveProjectIndex] = useState(0);
  const [hasScrollContainer, setHasScrollContainer] = useState(false);
  const setTrackRef = useCallback((element: HTMLDivElement | null) => {
    trackRef.current = element;
    scrollContainerRef.current = element
      ? findScrollableAncestor(element)
      : null;
  }, []);

  useEffect(() => {
    const narrow = window.matchMedia('(max-width: 767px)');
    const reduced = window.matchMedia('(prefers-reduced-motion: reduce)');
    const updateLayout = () => setStaticLayout(narrow.matches || reduced.matches);
    updateLayout();
    narrow.addEventListener('change', updateLayout);
    reduced.addEventListener('change', updateLayout);
    return () => {
      narrow.removeEventListener('change', updateLayout);
      reduced.removeEventListener('change', updateLayout);
    };
  }, []);

  useEffect(() => {
    setHasScrollContainer(Boolean(scrollContainerRef.current));
  }, []);

  useEffect(() => {
    props.onActiveProjectChange(activeProjectIndex);
  }, [activeProjectIndex, props.onActiveProjectChange]);

  const useStaticLayout = staticLayout || props.motionPaused;
  const trackHeight = `${Math.max(props.projects.length + 2, 4) * 100}vh`;

  return (
    <MotionPreferenceProvider>
      <div
        id="tun"
        ref={setTrackRef}
        data-mode={useStaticLayout ? 'static' : 'scroll'}
        data-active-project={String(
          Math.min(activeProjectIndex + 1, Math.max(props.projects.length, 1)),
        ).padStart(2, '0')}
        className="ff-tun-track"
        style={{
          height: useStaticLayout ? undefined : trackHeight,
          ['--ff-stage-cobalt' as string]: props.cobalt,
          ['--ff-stage-cream' as string]: props.cream,
        }}
      >
        {useStaticLayout ? (
          <FolioFlowStaticScene {...props} />
        ) : (
          <FolioFlowMotionScene
            {...props}
            trackRef={trackRef}
            scrollContainerRef={
              hasScrollContainer ? scrollContainerRef : undefined
            }
            activeProjectIndex={activeProjectIndex}
            onActiveProjectChange={setActiveProjectIndex}
          />
        )}
      </div>
    </MotionPreferenceProvider>
  );
}
