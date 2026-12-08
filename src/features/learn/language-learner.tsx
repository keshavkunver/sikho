"use client";

import { useMemo, useState } from "react";
import { BookOpen, Layers } from "lucide-react";
import type { CatalogLanguage, LearnerEntry } from "@/lib/data/catalog-types";
import type { CardResult } from "@/lib/learn/flashcards";
import { setStatus, toggleLearned } from "@/lib/progress/store";
import { useProgress, usePreferences } from "./browser-store";
import { FlashcardsView } from "./flashcards-view";
import { ProgressPanel } from "./progress-panel";
import { TabList, type TabDef } from "./tabs";
import { VocabularyView } from "./vocabulary-view";

const TABS: TabDef[] = [
  { id: "vocabulary", label: "Vocabulary", testId: "tab-vocabulary", icon: <BookOpen aria-hidden="true" size={18} /> },
  { id: "flashcards", label: "Flashcards", testId: "tab-flashcards", icon: <Layers aria-hidden="true" size={18} /> },
];

export function LanguageLearner({ language, entries }: { language: CatalogLanguage; entries: LearnerEntry[] }) {
  const dataset = language.dataset;
  const [tab, setTab] = useState("vocabulary");
  const { progress, persisted, update, clear, replace } = useProgress(language.id, dataset?.version ?? "1.0.0");
  const { prefs, update: updatePrefs } = usePreferences();
  const entryIds = useMemo(() => new Set(entries.map((e) => e.id)), [entries]);
  const rtl = language.direction === "rtl";
  const now = () => new Date().toISOString();

  function onResult(entryId: string, result: CardResult) {
    update((state) => setStatus(state, entryId, result === "known" ? "learned" : "practice", now()));
  }

  return (
    <div className="space-y-6">
      <ProgressPanel
        languageId={language.id}
        languageName={language.englishName}
        datasetVersion={dataset?.version ?? "1.0.0"}
        entryIds={entryIds}
        progress={progress}
        persisted={persisted}
        onReplace={replace}
        onReset={clear}
      />
      <div>
        <TabList tabs={TABS} active={tab} onChange={setTab} idPrefix="learner" label="Ways to study" />
        <div role="tabpanel" id="learner-panel-vocabulary" aria-labelledby="learner-tab-vocabulary" hidden={tab !== "vocabulary"} tabIndex={0} className="pt-5">
          <VocabularyView
            entries={entries}
            bcp47={language.bcp47}
            rtl={rtl}
            progress={progress}
            showNative={prefs.showNative}
            pageSize={prefs.pageSize}
            onShowNative={(showNative) => updatePrefs({ showNative })}
            onToggleLearned={(id) => update((state) => toggleLearned(state, id, now()))}
          />
        </div>
        <div role="tabpanel" id="learner-panel-flashcards" aria-labelledby="learner-tab-flashcards" hidden={tab !== "flashcards"} tabIndex={0} className="pt-5">
          <FlashcardsView
            entries={entries}
            bcp47={language.bcp47}
            rtl={rtl}
            active={tab === "flashcards"}
            progress={progress}
            direction={prefs.direction}
            onDirection={(direction) => updatePrefs({ direction })}
            onResult={onResult}
          />
        </div>
      </div>
    </div>
  );
}
