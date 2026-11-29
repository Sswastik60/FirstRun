import { useEffect, useRef, useState } from 'react';
import { ElementsStylePanel } from './devtools/ElementsStylePanel.jsx';
import { AiVariantsPanel } from './devtools/AiVariantsPanel.jsx';
import { TelemetryConsolePanel } from './devtools/TelemetryConsolePanel.jsx';
import { IconClose, IconCrosshair } from './Icons.jsx';

const VARIANT_TABS = [
  { key: 'prefilled', label: 'Variant B' },
  { key: 'variant_c', label: 'Variant C' },
  { key: 'control', label: 'Variant A (Control)' },
];

const DRAWER_TABS = [
  { id: 'elements', label: 'Elements' },
  { id: 'variants', label: 'AI & Sync' },
  { id: 'console', label: 'Console' },
];

function upsertCustomPatch(variant, selector, patchUpdate) {
  const existing = Array.isArray(variant?.customPatches) ? variant.customPatches : [];
  const idx = existing.findIndex((p) => p.selector === selector);
  const nextItem =
    idx >= 0
      ? { ...existing[idx], ...patchUpdate, selector }
      : { selector, isGoal: true, ...patchUpdate };
  const nextList =
    idx >= 0
      ? existing.map((item, i) => (i === idx ? nextItem : item))
      : [...existing, nextItem];

  return {
    ...variant,
    customPatches: nextList,
  };
}

export function DevToolsDrawer({
  experiment,
  draftVariants,
  editingKey,
  domOutline,
  pickedElement,
  pickMode,
  consoleLogs,
  isSaving,
  isRegenerating,
  isSyncing,
  flagsmithAdminConfigured,
  onChangeEditingKey,
  onDraftChange,
  onTogglePickMode,
  onHighlightSelector,
  onSaveVariants,
  onRegenerateAi,
  onSyncFlagsmith,
  onClose,
}) {
  const [activeTab, setActiveTab] = useState('elements');
  const [selectedSelector, setSelectedSelector] = useState('');
  const tabRefs = useRef([]);
  const [patchState, setPatchState] = useState({
    text: '',
    backgroundColor: '#22c55e',
    textColor: '#03150a',
    borderRadius: '6px',
    padding: '',
    fontSize: '',
    fontWeight: '700',
    customCss: '',
    hidden: false,
    isGoal: true,
  });

  const currentVariant = draftVariants?.[editingKey] || {};
  const isControlReadOnly = editingKey === 'control';

  useEffect(() => {
    if (!pickedElement?.selector) return;
    setActiveTab('elements');
    if (editingKey === 'control') {
      onChangeEditingKey('prefilled');
    }
    const targetVariant =
      editingKey === 'control' ? draftVariants?.prefilled : currentVariant;
    const savedPatch = (targetVariant?.customPatches || []).find(
      (p) => p.selector === pickedElement.selector,
    );
    const cs = pickedElement.computedStyles || {};

    setSelectedSelector(pickedElement.selector);
    setPatchState({
      text: savedPatch?.text ?? pickedElement.text ?? '',
      backgroundColor: savedPatch?.backgroundColor || cs.backgroundColor || '#22c55e',
      textColor: savedPatch?.textColor || cs.textColor || '#03150a',
      borderRadius: savedPatch?.borderRadius || cs.borderRadius || '6px',
      padding: savedPatch?.padding ?? '',
      fontSize: savedPatch?.fontSize ?? '',
      fontWeight: savedPatch?.fontWeight || '700',
      customCss: savedPatch?.customCss || '',
      hidden: Boolean(savedPatch?.hidden),
      isGoal: savedPatch?.isGoal ?? true,
    });
  }, [pickedElement]);

  useEffect(() => {
    if (!selectedSelector || editingKey === 'control') return;
    const savedPatch = (currentVariant?.customPatches || []).find(
      (p) => p.selector === selectedSelector,
    );
    const outlineNode = domOutline.find((n) => n.selector === selectedSelector);
    const cs =
      pickedElement?.selector === selectedSelector ? pickedElement.computedStyles || {} : {};
    const isHeroCta = Boolean(
      currentVariant?.ctaSelector && selectedSelector === currentVariant.ctaSelector,
    );
    const isHeroHeadline = Boolean(
      currentVariant?.headlineSelector && selectedSelector === currentVariant.headlineSelector,
    );
    const armFallbackText = isHeroCta
      ? currentVariant?.ctaText || undefined
      : isHeroHeadline
        ? currentVariant?.headlineText || undefined
        : undefined;
    setPatchState({
      text:
        savedPatch?.text ??
        armFallbackText ??
        outlineNode?.origText ??
        outlineNode?.text ??
        pickedElement?.text ??
        '',
      backgroundColor: savedPatch?.backgroundColor || cs.backgroundColor || '#22c55e',
      textColor: savedPatch?.textColor || cs.textColor || '#03150a',
      borderRadius: savedPatch?.borderRadius || cs.borderRadius || '6px',
      padding: savedPatch?.padding ?? '',
      fontSize: savedPatch?.fontSize ?? '',
      fontWeight: savedPatch?.fontWeight || '700',
      customCss: savedPatch?.customCss || '',
      hidden: Boolean(savedPatch?.hidden),
      isGoal: savedPatch?.isGoal ?? outlineNode?.kind === 'cta',
    });
  }, [editingKey]);

  function handleSelectFromOutline(node) {
    setSelectedSelector(node.selector);
    onHighlightSelector(node.selector);
    const savedPatch = (currentVariant?.customPatches || []).find(
      (p) => p.selector === node.selector,
    );
    setPatchState({
      text: savedPatch?.text ?? node.text ?? '',
      backgroundColor: savedPatch?.backgroundColor || '#22c55e',
      textColor: savedPatch?.textColor || '#03150a',
      borderRadius: savedPatch?.borderRadius || '6px',
      padding: savedPatch?.padding || '',
      fontSize: savedPatch?.fontSize || '',
      fontWeight: savedPatch?.fontWeight || '700',
      customCss: savedPatch?.customCss || '',
      hidden: Boolean(savedPatch?.hidden),
      isGoal: savedPatch?.isGoal ?? node.kind === 'cta',
    });
  }

  function updatePatchField(field, value) {
    const nextPatch = { ...patchState, [field]: value };
    setPatchState(nextPatch);
    if (!selectedSelector || isControlReadOnly) return;

    const updatedVariant = upsertCustomPatch(currentVariant, selectedSelector, nextPatch);
    onDraftChange({
      ...draftVariants,
      [editingKey]: updatedVariant,
    });
  }

  function updateVariantField(field, value) {
    if (isControlReadOnly) return;
    onDraftChange({
      ...draftVariants,
      [editingKey]: {
        ...currentVariant,
        [field]: value,
      },
    });
  }

  function removeCustomPatch(selectorToRemove) {
    const nextPatches = (currentVariant?.customPatches || []).filter(
      (p) => p.selector !== selectorToRemove,
    );
    onDraftChange({
      ...draftVariants,
      [editingKey]: {
        ...currentVariant,
        customPatches: nextPatches,
      },
    });
  }

  function handleTabKeyDown(e, index) {
    let nextIdx = null;
    if (e.key === 'ArrowRight') nextIdx = (index + 1) % DRAWER_TABS.length;
    else if (e.key === 'ArrowLeft') nextIdx = (index - 1 + DRAWER_TABS.length) % DRAWER_TABS.length;
    else if (e.key === 'Home') nextIdx = 0;
    else if (e.key === 'End') nextIdx = DRAWER_TABS.length - 1;
    if (nextIdx === null) return;
    e.preventDefault();
    setActiveTab(DRAWER_TABS[nextIdx].id);
    tabRefs.current[nextIdx]?.focus();
  }

  return (
    <aside className="devtools-drawer" aria-label="F12 Spatial Variant Designer">
      <div className="devtools-header">
        <button
          type="button"
          className={`devtools-pill-btn ${pickMode ? 'is-selected' : ''}`}
          aria-pressed={pickMode}
          aria-label="Inspect element on live page"
          onClick={onTogglePickMode}
        >
          <IconCrosshair size={13} />
          Pick
        </button>

        <div className="devtools-tabs" role="tablist" aria-label="Inspector sections">
          {DRAWER_TABS.map((tab, idx) => {
            const selected = activeTab === tab.id;
            const label =
              tab.id === 'console' ? `${tab.label} (${consoleLogs.length})` : tab.label;
            return (
              <button
                key={tab.id}
                ref={(el) => {
                  tabRefs.current[idx] = el;
                }}
                id={`dt-tab-${tab.id}`}
                type="button"
                role="tab"
                aria-selected={selected}
                tabIndex={selected ? 0 : -1}
                className="devtools-tab"
                onClick={() => setActiveTab(tab.id)}
                onKeyDown={(e) => handleTabKeyDown(e, idx)}
              >
                {label}
              </button>
            );
          })}
        </div>

        <button
          type="button"
          className="devtools-close"
          onClick={onClose}
          aria-label="Close DevTools Inspector"
        >
          <IconClose size={16} />
        </button>
      </div>

      <div className="devtools-arm-bar">
        <span className="devtools-label">Target Arm:</span>
        {VARIANT_TABS.map((t) => (
          <button
            key={t.key}
            type="button"
            aria-pressed={editingKey === t.key}
            className={`devtools-pill-btn ${editingKey === t.key ? 'is-selected' : ''}`}
            onClick={() => onChangeEditingKey(t.key)}
          >
            {t.label}
          </button>
        ))}
      </div>

      <div className="devtools-body">
        <div
          role="tabpanel"
          aria-labelledby="dt-tab-elements"
          hidden={activeTab !== 'elements'}
        >
          <ElementsStylePanel
            domOutline={domOutline}
            selectedSelector={selectedSelector}
            pickMode={pickMode}
            isControlReadOnly={isControlReadOnly}
            patchState={patchState}
            editingKey={editingKey}
            customPatches={currentVariant?.customPatches || []}
            onTogglePickMode={onTogglePickMode}
            onSelectFromOutline={handleSelectFromOutline}
            onUpdatePatchField={updatePatchField}
            onRemoveCustomPatch={removeCustomPatch}
          />
        </div>

        <div
          role="tabpanel"
          aria-labelledby="dt-tab-variants"
          hidden={activeTab !== 'variants'}
        >
          <AiVariantsPanel
            experiment={experiment}
            currentVariant={currentVariant}
            isControlReadOnly={isControlReadOnly}
            isRegenerating={isRegenerating}
            isSyncing={isSyncing}
            flagsmithAdminConfigured={flagsmithAdminConfigured}
            onUpdateVariantField={updateVariantField}
            onRegenerateAi={onRegenerateAi}
            onSyncFlagsmith={onSyncFlagsmith}
          />
        </div>

        <div
          role="tabpanel"
          aria-labelledby="dt-tab-console"
          tabIndex={activeTab === 'console' && consoleLogs.length === 0 ? 0 : undefined}
          hidden={activeTab !== 'console'}
        >
          <TelemetryConsolePanel consoleLogs={consoleLogs} />
        </div>
      </div>

      <div className="devtools-footer">
        <button
          type="button"
          className="wb-btn wb-btn-primary full-width"
          disabled={isSaving}
          onClick={() => onSaveVariants(draftVariants)}
        >
          {isSaving ? 'Saving to Snapshot & /live Link…' : 'Save Custom Design to Experiment'}
        </button>
      </div>
    </aside>
  );
}
