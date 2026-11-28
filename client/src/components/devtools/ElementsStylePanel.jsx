const COLOR_SWATCHES = ['#e50914', '#0f766e', '#0369a1', '#7c3aed', '#d97706', '#111827'];
const RADIUS_OPTIONS = [
  { label: 'Sharp', value: '0px' },
  { label: 'Rounded', value: '6px' },
  { label: 'Soft', value: '12px' },
  { label: 'Pill', value: '999px' },
];
const PADDING_OPTIONS = [
  { label: 'Default', value: '' },
  { label: 'Compact', value: '8px 14px' },
  { label: 'Medium', value: '12px 22px' },
  { label: 'Hero XL', value: '16px 32px' },
];

export function ElementsStylePanel({
  domOutline,
  selectedSelector,
  pickMode,
  isControlReadOnly,
  patchState,
  editingKey,
  customPatches,
  onTogglePickMode,
  onSelectFromOutline,
  onUpdatePatchField,
  onRemoveCustomPatch,
}) {
  return (
    <>
      <div className="devtools-section">
        <div className="devtools-row-between">
          <span className="devtools-label">Page Elements ({domOutline.length})</span>
          <button
            type="button"
            className="devtools-mini-btn"
            aria-pressed={pickMode}
            onClick={onTogglePickMode}
          >
            {pickMode ? 'Cancel Pick' : 'Click Page to Pick'}
          </button>
        </div>
        <div className="dom-tree-box">
          {domOutline.length === 0 ? (
            <p className="devtools-muted">
              Select &ldquo;Click Page to Pick&rdquo; and tap any button, heading, or section on
              the live site.
            </p>
          ) : (
            domOutline.map((node) => (
              <button
                key={node.selector}
                type="button"
                className={`dom-node-item ${selectedSelector === node.selector ? 'is-selected' : ''}`}
                onClick={() => onSelectFromOutline(node)}
              >
                <span className="dom-tag">&lt;{node.tag}&gt;</span>
                <span className="dom-text">{node.text}</span>
              </button>
            ))
          )}
        </div>
      </div>

      <div className="devtools-section">
        <span className="devtools-label">
          Live Designer {selectedSelector ? `· ${selectedSelector}` : ''}
        </span>

        {!selectedSelector ? (
          <p className="devtools-muted">
            Select an element above or tap directly on the live website to customize copy, button
            colors, pill shape, size, or hide a noisy section.
          </p>
        ) : isControlReadOnly ? (
          <p className="devtools-muted">
            Control A stays unmodified as baseline. Switch Target Arm above to{' '}
            <strong>Variant B</strong> or <strong>Variant C</strong> to design changes.
          </p>
        ) : (
          <div className="designer-stack">
            <div className="field-group">
              <label className="devtools-field-label" htmlFor="dt-text">
                Element / Button Text
              </label>
              <input
                id="dt-text"
                type="text"
                className="devtools-input"
                value={patchState.text}
                onChange={(e) => onUpdatePatchField('text', e.target.value)}
              />
            </div>

            <div className="designer-two-col">
              <div className="field-group">
                <label className="devtools-field-label" htmlFor="dt-bg">
                  Fill Color
                </label>
                <div className="color-input-wrap">
                  <input
                    id="dt-bg"
                    type="color"
                    aria-label="Fill color picker"
                    value={patchState.backgroundColor || '#0f766e'}
                    onChange={(e) => onUpdatePatchField('backgroundColor', e.target.value)}
                  />
                  <input
                    type="text"
                    aria-label="Fill color hex value"
                    className="devtools-input"
                    value={patchState.backgroundColor}
                    onChange={(e) => onUpdatePatchField('backgroundColor', e.target.value)}
                  />
                </div>
              </div>

              <div className="field-group">
                <label className="devtools-field-label" htmlFor="dt-fg">
                  Text Color
                </label>
                <div className="color-input-wrap">
                  <input
                    id="dt-fg"
                    type="color"
                    aria-label="Text color picker"
                    value={patchState.textColor || '#ffffff'}
                    onChange={(e) => onUpdatePatchField('textColor', e.target.value)}
                  />
                  <input
                    type="text"
                    aria-label="Text color hex value"
                    className="devtools-input"
                    value={patchState.textColor}
                    onChange={(e) => onUpdatePatchField('textColor', e.target.value)}
                  />
                </div>
              </div>
            </div>

            <div className="swatch-row">
              {COLOR_SWATCHES.map((hex) => (
                <button
                  key={hex}
                  type="button"
                  className="swatch-dot"
                  style={{ backgroundColor: hex }}
                  aria-label={`Apply fill color ${hex}`}
                  onClick={() => onUpdatePatchField('backgroundColor', hex)}
                />
              ))}
            </div>

            <div className="designer-two-col">
              <div className="field-group">
                <label className="devtools-field-label" htmlFor="dt-radius">
                  Button Shape
                </label>
                <select
                  id="dt-radius"
                  className="devtools-input"
                  value={patchState.borderRadius}
                  onChange={(e) => onUpdatePatchField('borderRadius', e.target.value)}
                >
                  {RADIUS_OPTIONS.map((opt) => (
                    <option key={opt.value} value={opt.value}>
                      {opt.label} ({opt.value})
                    </option>
                  ))}
                </select>
              </div>

              <div className="field-group">
                <label className="devtools-field-label" htmlFor="dt-padding">
                  Button Size
                </label>
                <select
                  id="dt-padding"
                  className="devtools-input"
                  value={patchState.padding}
                  onChange={(e) => onUpdatePatchField('padding', e.target.value)}
                >
                  {PADDING_OPTIONS.map((opt) => (
                    <option key={opt.label} value={opt.value}>
                      {opt.label}
                    </option>
                  ))}
                </select>
              </div>
            </div>

            <div className="field-group">
              <label className="devtools-field-label" htmlFor="dt-css">
                Custom CSS Rules (F12 Style Box)
              </label>
              <input
                id="dt-css"
                type="text"
                className="devtools-input"
                placeholder="letter-spacing: 0.5px; box-shadow: 0 8px 24px rgba(0,0,0,0.3)"
                value={patchState.customCss}
                onChange={(e) => onUpdatePatchField('customCss', e.target.value)}
              />
            </div>

            <div className="designer-check-row">
              <label className="devtools-check">
                <input
                  type="checkbox"
                  checked={patchState.hidden}
                  onChange={(e) => onUpdatePatchField('hidden', e.target.checked)}
                />
                Hide / Remove Section
              </label>
              <label className="devtools-check">
                <input
                  type="checkbox"
                  checked={patchState.isGoal}
                  onChange={(e) => onUpdatePatchField('isGoal', e.target.checked)}
                />
                Track Click as Goal
              </label>
            </div>
          </div>
        )}

        {customPatches.length > 0 && (
          <div className="mt-2">
            <span className="devtools-label">Active Custom Edits ({editingKey}):</span>
            <div className="patch-chip-list">
              {customPatches.map((p) => (
                <button
                  key={p.selector}
                  type="button"
                  className="devtools-pill-btn"
                  aria-label={`Remove edit for ${p.selector}`}
                  onClick={() => onRemoveCustomPatch(p.selector)}
                >
                  Remove {p.selector}
                </button>
              ))}
            </div>
          </div>
        )}
      </div>
    </>
  );
}
