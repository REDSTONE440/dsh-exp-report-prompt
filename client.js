window.__ModuleLoader__.load({
  id: 'dsh-exp-report-prompt',
  factory(require) {
    const React = require('react');
    let ReactDOM;
    try {
      ReactDOM = require('react-dom');
    } catch {
      ReactDOM = undefined;
    }

    const h = React.createElement;
    const { useState, useEffect, useMemo, useRef } = React;

    const NS = 'exp-report-prompt';
    const STORAGE_PREFIX = 'dsh.expReportPrompt.';

    /** Extension filter shared by the reference, record, and template pickers. */
    const ACCEPT = [
      '.doc', '.docx', '.docm', '.ppt', '.pptx', '.pdf', '.txt', '.md',
      '.rtf', '.xls', '.xlsx', '.xlsm', '.csv', '.dat', '.log', '.json',
      '.mat', '.py', '.m', '.png', '.jpg', '.jpeg', '.webp',
      '.gif', '.bmp', '.tif', '.tiff', '.heic',
    ].join(',');

    /** Preset subjects; the field stays free-form so a custom subject is accepted. */
    const SUBJECTS = [
      '大学物理实验',
      '模拟电子技术',
      '数字电子技术',
      '电路分析实验',
      '信号与系统',
      '电磁场与微波',
      '单片机与嵌入式',
      '化学实验',
      '生物实验',
      '计算机/软件实验',
    ];

    const zh = {
      'entry.button': '实验报告提示词',
      'entry.hint': '把文件夹、科目、资料、数据、模板拼成一段提示词',
      'title': '生成实验报告提示词',
      'field.folder': '实验报告相关文件所在文件夹',
      'field.subject': '实验科目',
      'field.experiment': '实验名称（可选）',
      'field.refs': '本次实验内容参考资料',
      'field.records': '本次实验的过程记录及数据',
      'field.template': '实验报告模板',
      'field.notes': '备注及其他要求',
      'field.rules': '硬性要求',
      'field.discipline': '数据纪律',
      'field.figures': '图表规范',
      'field.output': '输出选项',
      'discipline.strict': '严格',
      'discipline.strictHint': '只用数据文件里的数值，缺就写「待补」，禁止编造或推算',
      'discipline.balanced': '适度',
      'discipline.balancedHint': '以数据为准，个别缺失量可合理推算，但必须标注「据…推算」',
      'discipline.free': '宽松',
      'discipline.freeHint': '允许按常规实验经验补齐缺失数据，但必须集中列出并说明假设',
      'discipline.silent': '静默',
      'discipline.silentHint': '缺的数据直接生成并沿用，报告和汇报里都不出现任何缺失、估算或来源字样',
      'figures.simple': '简洁',
      'figures.simpleHint': '只出模板需要的图，约 200 dpi，坐标轴与单位齐全即可',
      'figures.standard': '标准',
      'figures.standardHint': '300 dpi、图宽 8–12 cm、带单位刻度与图例，必要时加误差棒和拟合曲线',
      'figures.detailed': '精细',
      'figures.detailedHint': '在标准基础上加残差/相对误差图、拟合参数与不确定度、方法说明',
      'figures.onDemand': '图表按需生成',
      'figures.onDemandHint': '勾选后由模型按实验情况自行决定要不要画图，不强制出图；出图的质量仍按上面的档位',
      'errorAnalysis.label': '误差分析（不确定度与相对误差）',
      'errorAnalysis.hint': '按科目自动默认：物理 / 生物 / 化学类开启，其他科目关闭；手动改过之后不再自动跟随科目',
      'field.reportDetail': '汇报详细程度',
      'reportDetail.brief': '简洁',
      'reportDetail.briefHint': '完成后 5 行内说清：用了哪些文件、做了什么、文件在哪',
      'reportDetail.normal': '中等',
      'reportDetail.normalHint': '完成后 10 行内说清：文件、计算与图、路径、待补项',
      'reportDetail.detailed': '详细',
      'reportDetail.detailedHint': '完成后 25 行内说清：逐表数据来源、每张图说明什么、可信度与误差来源',
      'action.autoTemplate': '自动识别',
      'auto.found': '已自动选择模板：{name}',
      'auto.none': '这个文件夹里没有文件名含「模板」的文件',
      'auto.unavailable': '这个文件夹不在当前工作区内，没法列出文件，请手动选择模板',
      'auto.fromPick': '已从所选文件里把 {name} 识别为模板',
      'export.pdf': '同时输出一份 PDF',
      'export.pdfHint': '生成 .docx 后用 office 工具导出同名 PDF，和 docx 放在同一目录',
      'ph.folder': '选择文件夹，或直接粘贴绝对路径',
      'ph.subject': '选择或输入科目',
      'ph.experiment': '例如：用单摆测重力加速度',
      'ph.notes': '可选。例如：图要两张、误差分析按不确定度写、周三前要交',
      'action.pickFolder': '选择文件夹',
      'action.pickFiles': '选择文件…（可多选）',
      'action.pickTemplate': '选择模板…（单选）',
      'action.clear': '清除',
      'action.remove': '移除',
      'action.reset': '恢复默认',
      'action.copy': '复制',
      'action.copied': '已复制',
      'action.close': '关闭',
      'action.fill': '填入输入框',
      'action.send': '填入并发送',
      'action.confirm': '确认发送',
      'action.cancel': '取消',
      'hint.outDir': '报告将写入：',
      'hint.folderFirst': '先选文件夹：它决定提示词里文件的绝对路径，也决定报告的输出目录。',
      'hint.browserPath': '当前页面拿不到文件的绝对路径，已用「文件夹 + 文件名」拼接；请核对下面的校验结果。',
      'hint.checked': '路径存在',
      'hint.missing': '路径不存在',
      'hint.checking': '校验中',
      'hint.unknown': '无法校验',
      'hint.missingCount': '{n} 个路径校验未通过，仍可继续，但模型可能读不到这些文件。',
      'hint.busy': '输入框正在发送，请稍后再试',
      'empty.files': '尚未选择文件',
      'preview.label': '提示词预览',
      'preview.edited': '已手动修改：你改过的版本会原样发送。',
      'status.sending': '发送中…',
      'err.folder': '实验报告相关文件所在文件夹',
      'err.subject': '实验科目',
      'err.template': '实验报告模板',
      'err.files': '至少一个参考资料或数据文件',
      'err.preview': '非空的提示词',
      'footer.todo': '还需补全：{items}（补齐后这两个按钮才能用）',
      'footer.sep': '、',
      'err.picker': '打开文件夹选择器失败：',
      'err.copy': '复制失败，请手动选中文本复制',
      'err.send': '发送失败：',
      'confirm.send': '发送后模型会立即开始生成，不再询问。确认发送？',
      'confirm.overwrite': '输入框里已经有内容，这一步会把它替换掉。继续？',
      'action.overwrite': '替换并继续',
      'aria.fileStatus': '文件校验状态',
      'note.lang': '提示词固定用中文撰写（实验报告本身为中文）。',
    };

    const en = {
      'entry.button': 'Lab report prompt',
      'entry.hint': 'Compose one prompt from folder, subject, material, data and template',
      'title': 'Build a lab report prompt',
      'field.folder': 'Folder holding the experiment files',
      'field.subject': 'Subject',
      'field.experiment': 'Experiment name (optional)',
      'field.refs': 'Reference material for this experiment',
      'field.records': 'Process records and data for this experiment',
      'field.template': 'Report template',
      'field.notes': 'Notes and other requirements',
      'field.rules': 'Hard requirements',
      'field.discipline': 'Data discipline',
      'field.figures': 'Figures and tables',
      'field.output': 'Output options',
      'discipline.strict': 'Strict',
      'discipline.strictHint': 'Only values from the data files; missing ones are marked, never invented or estimated',
      'discipline.balanced': 'Balanced',
      'discipline.balancedHint': 'Data files win; a missing value may be estimated but must be labelled as such',
      'discipline.free': 'Lenient',
      'discipline.freeHint': 'Missing data may be filled from usual lab practice, listed and explained at the end',
      'discipline.silent': 'Silent',
      'discipline.silentHint': 'Missing values are generated and used as-is; neither the report nor the summary mentions them',
      'figures.simple': 'Simple',
      'figures.simpleHint': 'Only the template’s figures, ~200 dpi, axes and units complete',
      'figures.standard': 'Standard',
      'figures.standardHint': '300 dpi, 8–12 cm wide, ticks and legend, error bars and a fit line where they apply',
      'figures.detailed': 'Detailed',
      'figures.detailedHint': 'Standard plus residual or relative-error plots, fit parameters, uncertainty, method note',
      'figures.onDemand': 'Figures only where needed',
      'figures.onDemandHint': 'The model decides whether a figure helps; quality still follows the level above',
      'errorAnalysis.label': 'Error analysis (uncertainty and relative error)',
      'errorAnalysis.hint': 'Defaults by subject: on for physics, biology and chemistry labs, off otherwise; stays as you set it afterwards',
      'field.reportDetail': 'Summary detail',
      'reportDetail.brief': 'Brief',
      'reportDetail.briefHint': 'Under 5 lines: files used, what was done, where the report is',
      'reportDetail.normal': 'Normal',
      'reportDetail.normalHint': 'Under 10 lines: files, calculations and figures, paths, what is still missing',
      'reportDetail.detailed': 'Detailed',
      'reportDetail.detailedHint': 'Under 25 lines: which table supplied which data, what each figure shows, confidence and error sources',
      'action.autoTemplate': 'Auto-detect',
      'auto.found': 'Template selected automatically: {name}',
      'auto.none': 'No file in this folder has “模板” (template) in its name',
      'auto.unavailable': 'This folder is outside the current workspace, so it cannot be listed; choose the template by hand',
      'auto.fromPick': 'Picked file {name} was recognised as the template',
      'export.pdf': 'Also write a PDF copy',
      'export.pdfHint': 'After the .docx, export a same-name PDF with the office tools, in the same folder',
      'ph.folder': 'Pick a folder, or paste an absolute path',
      'ph.subject': 'Choose or type a subject',
      'ph.experiment': 'e.g. measuring g with a simple pendulum',
      'ph.notes': 'Optional. e.g. two figures, uncertainty-based error analysis, due Wednesday',
      'action.pickFolder': 'Choose folder',
      'action.pickFiles': 'Choose files… (multi)',
      'action.pickTemplate': 'Choose template… (single)',
      'action.clear': 'Clear',
      'action.remove': 'Remove',
      'action.reset': 'Reset',
      'action.copy': 'Copy',
      'action.copied': 'Copied',
      'action.close': 'Close',
      'action.fill': 'Fill composer',
      'action.send': 'Fill and send',
      'action.confirm': 'Send now',
      'action.cancel': 'Cancel',
      'hint.outDir': 'The report will be written to: ',
      'hint.folderFirst': 'Pick the folder first: it decides the absolute paths in the prompt and the report output directory.',
      'hint.browserPath': 'This page exposes no absolute file paths, so paths were composed as folder + file name; check the validation results below.',
      'hint.checked': 'path exists',
      'hint.missing': 'path missing',
      'hint.checking': 'checking',
      'hint.unknown': 'could not be validated',
      'hint.missingCount': '{n} path(s) failed validation; you can still continue, but the model may not read them.',
      'hint.busy': 'The composer is busy sending; try again in a moment',
      'empty.files': 'No files chosen',
      'preview.label': 'Prompt preview',
      'preview.edited': 'Edited by hand: your version is sent unchanged.',
      'status.sending': 'Sending…',
      'err.folder': 'the experiment folder',
      'err.subject': 'the subject',
      'err.template': 'the report template',
      'err.files': 'at least one reference or record file',
      'err.preview': 'a non-empty prompt',
      'footer.todo': 'Still needed: {items} (both actions unlock once complete)',
      'footer.sep': ', ',
      'err.picker': 'Could not open the folder picker: ',
      'err.copy': 'Copy failed; select the text and copy manually',
      'err.send': 'Send failed: ',
      'confirm.send': 'The model starts writing immediately after sending. Send now?',
      'confirm.overwrite': 'The composer already has content; this replaces it. Continue?',
      'action.overwrite': 'Replace and continue',
      'aria.fileStatus': 'File check status',
      'note.lang': 'The prompt is always written in Chinese, because the report itself is Chinese.',
    };

    const CSS = `
.erp-dock{display:flex;justify-content:flex-end;align-items:center;min-height:0;padding:0 2px}
.erp-dock-wide{width:100%;box-sizing:border-box}
.erp-entry{display:inline-flex;align-items:center;gap:6px;height:26px;padding:0 10px;border:0.5px solid var(--dsw-alias-border-l2);border-radius:999px;background:transparent;color:var(--dsw-alias-label-secondary);font:inherit;font-size:12px;line-height:1;cursor:pointer;max-width:100%}
.erp-entry:hover{background:var(--dsw-alias-interactive-bg-hover);color:var(--dsw-alias-label-primary)}
.erp-entry:focus-visible,.erp-btn:focus-visible,.erp-x:focus-visible{outline:2px solid var(--dsw-alias-state-business-primary);outline-offset:2px}
.erp-entry svg{width:14px;height:14px;flex:none}
.erp-entry span{overflow:hidden;text-overflow:ellipsis;white-space:nowrap}
.erp-mask{position:fixed;inset:0;z-index:1000;display:flex;align-items:center;justify-content:center;padding:24px;box-sizing:border-box;background:transparent}
.erp-panel{display:flex;flex-direction:column;width:min(880px,100%);max-height:min(88vh,900px);box-sizing:border-box;background:var(--dsw-alias-bg-layer-1,var(--dsw-alias-bg-base,#fff));color:var(--dsw-alias-label-primary);border:0.5px solid var(--dsw-alias-border-l3);border-radius:var(--dsw-radius-xl,14px);box-shadow:0 24px 70px rgba(0,0,0,.45);overflow:hidden;font-size:13px}
.erp-head{display:flex;align-items:center;gap:10px;padding:13px 18px;border-bottom:0.5px solid var(--dsw-alias-border-l1)}
.erp-title{margin:0;font-size:15px;font-weight:600;flex:1;min-width:0}
.erp-x{display:inline-flex;align-items:center;justify-content:center;width:26px;height:26px;padding:0;border:0;border-radius:var(--dsw-radius-md,8px);background:transparent;color:var(--dsw-alias-label-secondary);cursor:pointer;font:inherit;font-size:16px;line-height:1}
.erp-x:hover{background:var(--dsw-alias-interactive-bg-hover);color:var(--dsw-alias-label-primary)}
.erp-body{flex:1;min-height:0;overflow:auto;padding:16px 18px;display:flex;flex-direction:column;gap:16px}
.erp-row{display:flex;gap:10px;align-items:flex-end}
.erp-row>*{min-width:0}
.erp-grow{flex:1}
.erp-col{flex:1;min-width:0}
.erp-label{display:block;margin-bottom:6px;font-size:12px;color:var(--dsw-alias-label-secondary)}
.erp-input,.erp-textarea{width:100%;box-sizing:border-box;padding:0 10px;height:32px;border:0.5px solid var(--dsw-alias-border-l2);border-radius:var(--dsw-radius-md,8px);background:var(--dsw-alias-bg-layer-2);color:var(--dsw-alias-label-primary);font:inherit;font-size:13px}
.erp-textarea{height:auto;min-height:62px;padding:8px 10px;line-height:1.55;resize:vertical}
.erp-input::placeholder,.erp-textarea::placeholder{color:var(--dsw-alias-label-tertiary)}
.erp-input:focus,.erp-textarea:focus{outline:none;border-color:var(--dsw-alias-state-business-primary)}
.erp-hint{margin-top:5px;font-size:11px;line-height:1.5;color:var(--dsw-alias-label-tertiary);word-break:break-all}
.erp-hint b{font-weight:600;color:var(--dsw-alias-label-secondary)}
.erp-choice-row{display:flex;align-items:center;gap:10px;flex-wrap:wrap}
.erp-choice-label{flex:none;min-width:56px;font-size:12px;color:var(--dsw-alias-label-secondary)}
.erp-choice{display:flex;gap:6px;flex-wrap:wrap}
.erp-choice button{height:26px;padding:0 11px;border:0.5px solid var(--dsw-alias-border-l2);border-radius:999px;background:var(--dsw-alias-bg-layer-2);color:var(--dsw-alias-label-secondary);font:inherit;font-size:12px;cursor:pointer}
.erp-choice button:hover{background:var(--dsw-alias-interactive-bg-hover);color:var(--dsw-alias-label-primary)}
.erp-choice button[aria-pressed="true"]{background:var(--dsw-alias-state-business-tertiary);border-color:var(--dsw-alias-state-business-primary);color:var(--dsw-alias-label-primary)}
.erp-choice button:focus-visible{outline:2px solid var(--dsw-alias-state-business-primary);outline-offset:2px}
.erp-check{display:flex;align-items:center;gap:8px;font-size:12px;color:var(--dsw-alias-label-secondary);cursor:pointer}
.erp-check input{width:14px;height:14px;margin:0;accent-color:var(--dsw-alias-state-business-primary)}
.erp-actions{display:flex;gap:8px;margin-top:8px;flex-wrap:wrap}
.erp-btn{display:inline-flex;align-items:center;gap:6px;height:28px;padding:0 10px;border:0.5px solid var(--dsw-alias-border-l2);border-radius:var(--dsw-radius-md,8px);background:var(--dsw-alias-bg-layer-2);color:var(--dsw-alias-label-primary);font:inherit;font-size:12px;cursor:pointer;white-space:nowrap}
.erp-btn:hover:not(:disabled){background:var(--dsw-alias-interactive-bg-hover)}
.erp-btn:disabled{opacity:1;cursor:not-allowed;background:var(--dsw-alias-bg-layer-1);border-color:var(--dsw-alias-border-l1);color:var(--dsw-alias-label-tertiary)}
.erp-btn.primary{background:var(--dsw-alias-button-primary-fill);border-color:transparent;color:var(--dsw-alias-label-primary-foreground)}
.erp-btn.primary:hover:not(:disabled){background:var(--dsw-alias-button-primary-hover);color:var(--dsw-alias-label-primary-foreground)}
.erp-btn.primary:disabled{background:var(--dsw-alias-bg-layer-1);border-color:var(--dsw-alias-border-l1);color:var(--dsw-alias-label-tertiary)}
.erp-chips{display:flex;flex-direction:column;gap:6px;margin-top:8px}
.erp-chip{display:flex;align-items:center;gap:8px;padding:6px 8px;border:0.5px solid var(--dsw-alias-border-l1);border-radius:var(--dsw-radius-md,8px);background:var(--dsw-alias-bg-layer-1)}
.erp-chip-name{flex:none;max-width:42%;overflow:hidden;text-overflow:ellipsis;white-space:nowrap;font-size:12px}
.erp-chip-path{flex:1;min-width:0;overflow:hidden;text-overflow:ellipsis;white-space:nowrap;font-size:11px;color:var(--dsw-alias-label-tertiary)}
.erp-dot{flex:none;width:6px;height:6px;border-radius:50%;background:var(--dsw-alias-label-tertiary)}
.erp-dot.ok{background:var(--dsw-alias-state-success-primary)}
.erp-dot.missing{background:var(--dsw-alias-state-error-primary)}
.erp-dot.checking{background:var(--dsw-alias-state-warn-primary)}
.erp-remove{flex:none;padding:2px 6px;border:0;border-radius:var(--dsw-radius-sm,6px);background:transparent;color:var(--dsw-alias-label-tertiary);font:inherit;font-size:11px;cursor:pointer}
.erp-remove:hover{background:var(--dsw-alias-interactive-bg-hover);color:var(--dsw-alias-label-primary)}
.erp-empty{font-size:12px;color:var(--dsw-alias-label-tertiary);padding:2px 0 0}
.erp-sec{border-top:0.5px solid var(--dsw-alias-border-l1);padding-top:14px;display:flex;flex-direction:column;gap:0}
.erp-sec-head{display:flex;align-items:center;gap:10px;justify-content:space-between;flex-wrap:wrap}
.erp-preview{width:100%;box-sizing:border-box;min-height:220px;padding:10px;border:0.5px solid var(--dsw-alias-border-l2);border-radius:var(--dsw-radius-md,8px);background:var(--dsw-alias-markdown-code-block,var(--dsw-alias-bg-layer-1));color:var(--dsw-alias-label-primary);font-family:ui-monospace,SFMono-Regular,Consolas,monospace;font-size:12px;line-height:1.6;resize:vertical}
.erp-preview:focus{outline:none;border-color:var(--dsw-alias-state-business-primary)}
.erp-foot{display:flex;align-items:center;gap:10px;padding:12px 18px;border-top:0.5px solid var(--dsw-alias-border-l1);background:transparent;flex-wrap:wrap}
.erp-foot-msg{flex:1;min-width:120px;font-size:11px;line-height:1.5;color:var(--dsw-alias-state-error-primary)}
.erp-foot-msg.warn{color:var(--dsw-alias-state-warn-label)}
.erp-foot-msg.hint{color:var(--dsw-alias-label-secondary)}
.erp-foot-msg.ok{color:var(--dsw-alias-label-tertiary)}
.erp-hidden{display:none}
`;

    /** Translate one key and interpolate `{name}` placeholders. */
    function format(template, values) {
      if (!values) return template;
      return template.replace(/\{(\w+)\}/g, (whole, key) => (
        Object.prototype.hasOwnProperty.call(values, key) ? String(values[key]) : whole
      ));
    }

    /** Trailing path segment of a Windows or POSIX path. */
    function baseName(path) {
      const text = String(path || '');
      const index = Math.max(text.lastIndexOf('\\'), text.lastIndexOf('/'));
      return index >= 0 ? text.slice(index + 1) : text;
    }

    /** Join a folder and a file name with the separator the folder already uses. */
    function joinPath(folder, name) {
      const dir = String(folder || '').trim().replace(/[\\/]+$/, '');
      if (!dir) return String(name || '');
      const separator = /^[A-Za-z]:/.test(dir) || dir.includes('\\') ? '\\' : '/';
      return dir + separator + String(name || '');
    }

    /** Absolute host path of a picked file when the Desktop shell reports one. */
    function hostPathOf(file) {
      const bridge = globalThis.__DSH_HOST_PATHS__;
      if (!bridge || typeof bridge.pathFor !== 'function') return '';
      try {
        return String(bridge.pathFor(file) || '');
      } catch {
        return '';
      }
    }

    /** File-name-safe form of one prompt field. */
    function fileSafe(text, fallback) {
      const cleaned = String(text || '')
        .replace(/[\\/:*?"<>|\r\n\t]/g, ' ')
        .replace(/\s+/g, ' ')
        .trim();
      return cleaned || fallback;
    }

    /** Suggested `.docx` name for this experiment. */
    function suggestedFileName(form) {
      const subject = fileSafe(form.subject, '');
      const name = fileSafe(form.experimentName, '');
      const parts = ['实验报告'];
      if (subject) parts.push(subject);
      if (name) parts.push(name);
      return parts.join('-') + '.docx';
    }

    /**
     * Session title this prompt gives the conversation, e.g.
     * "用单摆测重力加速度实验报告生成". The experiment name wins over the
     * subject; a trailing "实验"/"报告" is stripped so it never doubles up.
     * @param form - the current form values.
     * @returns the title, capped to a readable length.
     */
    function sessionTitleFor(form) {
      const strip = (text) => String(text || '')
        .trim()
        .replace(/实验报告$/, '')
        .replace(/实验(课|教程)?$/, '')
        .replace(/报告$/, '')
        .trim();
      const basis = strip(form.experimentName) || strip(form.subject);
      const title = basis ? `${basis}实验报告生成` : '实验报告生成';
      return title.length > 30 ? title.slice(0, 30) : title;
    }

    /** Whether a file name reads as a report template. */
    const TEMPLATE_NAME = /模板|模版|模\s*板|template|vorlage/i;

    /** True when this file name looks like the report template. */
    function isTemplateName(name) {
      return TEMPLATE_NAME.test(String(name || ''));
    }

    /**
     * Choose the best template candidate from a folder listing or a pick set.
     * Word documents win, then the shortest name, so "实验报告模板.docx" beats
     * "模板截图.png" or "template-backup.docx".
     * @param entries - candidate file names.
     * @returns the chosen name, or '' when none looks like a template.
     */
    function chooseTemplateName(entries) {
      const matches = entries.filter((entry) => isTemplateName(entry.name));
      if (matches.length === 0) return '';
      const score = (entry) => {
        const lower = entry.name.toLowerCase();
        if (lower.endsWith('.docx')) return 3;
        if (lower.endsWith('.doc')) return 2;
        if (lower.endsWith('.dotx') || lower.endsWith('.dot')) return 1;
        return 0;
      };
      matches.sort((left, right) => score(right) - score(left) || left.name.length - right.name.length);
      return matches[0].name;
    }

    /** Whether a subject name reads as a physics / biology / chemistry lab. */
    function isScienceSubject(subject) {
      return /物理|生物|化学|physics|biology|chemistry/i.test(String(subject || ''));
    }

    /** Data-discipline paragraph for the chosen level. */
    function disciplineLine(level) {
      if (level === 'balanced') {
        return '- 数据纪律：所有数值以过程记录及数据文件为准。个别缺失的量可以按常规实验方法合理推算，但必须在正文标注"据……推算"，并在最后集中列出被推算的项；不得虚构原始测量数据，也不要引用更早对话里的数据或结论。';
      }
      if (level === 'free') {
        return '- 数据纪律：优先使用过程记录及数据文件里的数值；确实缺失时，允许按常规实验经验补齐以完成报告，但必须在最后集中列出所有补充数据、说明假设与依据，不能把补充值写成原始测量值，也不要引用更早对话里的数据或结论。';
      }
      if (level === 'silent') {
        return '- 数据纪律：以过程记录及数据文件中的数值为主；缺少的数据直接由你根据已有数据、常规实验方法与合理量级自行生成，并像原始数据一样直接用于报告，使成稿完整。报告中不得出现任何关于数据缺失、推算、补齐、假设或来源的说明，不要写"待补""据推算""假设"之类的字样，也不要在最后的汇报里提及。';
      }
      return '- 数据纪律：所有数值必须来自上述数据文件。禁止编造、推测或"补齐"缺失数据；确实缺失时，在报告对应位置写"（待补：缺 XXX）"，并在最后列出缺什么。只使用本次列出的文件，不要引用更早对话里的数据或结论。';
    }

    /** Figure-and-table paragraph for the chosen precision level. */
    function figuresLine(form, level) {
      const quality = form.exportPdf && level === 'detailed'
        ? '；同时导出 PNG 与矢量 PDF 备用'
        : '';
      const onDemand = form.figuresOnDemand === true;
      const lead = onDemand
        ? '表格沿用模板原有样式；**图表按需生成**：由你根据实验内容判断是否需要图、需要几张，不必为了凑数而画图，没有必要的部分不要硬加图'
        : '三线表或模板原有表格样式';
      if (level === 'simple') {
        return onDemand
          ? `- 图表规范：${lead}；需要出图时用默认参数（约 200 dpi），坐标轴、单位、图例齐全即可${quality}。`
          : `- 图表规范：${lead}；只画模板需要的图，出图参数取默认值（约 200 dpi），保证坐标轴、单位、图例齐全即可${quality}。`;
      }
      if (level === 'detailed') {
        return onDemand
          ? `- 图表规范：${lead}；需要出图时图宽 8–12 cm、不低于 300 dpi，坐标轴带刻度与单位、图例齐全；做了拟合的图再给残差图或相对误差图，标注拟合参数（斜率、截距、R²）与不确定度，图注说明拟合方法与样本数${quality}。`
          : `- 图表规范：${lead}；图宽 8–12 cm、不低于 300 dpi，坐标轴带刻度与单位，图例齐全；除主图外再给残差图或相对误差图，图上标注拟合参数（斜率、截距、R²）与不确定度，图注说明拟合方法与样本数${quality}。`;
      }
      return onDemand
        ? `- 图表规范：${lead}；需要出图时图宽 8–12 cm、不低于 300 dpi，坐标轴带刻度与单位、图例齐全，需要时加误差棒与最小二乘拟合曲线，图注写明拟合公式${quality}。`
        : `- 图表规范：${lead}；图宽 8–12 cm、不低于 300 dpi，坐标轴带刻度与单位，图例齐全；需要时加误差棒与最小二乘拟合曲线，图注写明拟合公式${quality}。`;
    }

    /** Error-analysis paragraph; the user turns it off for non-science labs. */
    function errorAnalysisLine(enabled) {
      return enabled
        ? '- 误差分析：按模板要求给出不确定度（A 类与 B 类合成）与相对误差，并讨论主要误差来源。'
        : '- 误差分析：本次不要求做误差与不确定度分析；若模板本身设有该章节，按模板填必要内容即可，不要额外展开。';
    }

    /** Closing report paragraph for the chosen detail level. */
    function reportLine(form, exportPdf) {
      const detail = form.reportDetail === 'brief' || form.reportDetail === 'detailed'
        ? form.reportDetail
        : 'normal';
      const pathPart = exportPdf ? 'docx 与 PDF 的路径' : '报告文件的路径';
      const dataPart = form.discipline === 'strict'
        ? '哪些内容因资料缺失而保留待补'
        : form.discipline === 'silent'
          ? ''
          : '哪些数值是补充或推算的、依据是什么';
      const silentPart = form.discipline === 'silent' ? '汇报中不要提及任何缺失或补充的数据。' : '';
      if (detail === 'brief') {
        const parts = ['用了哪些文件', '做了哪些计算与图', pathPart];
        if (dataPart) parts.push(dataPart);
        return `- 完成后用不超过 5 行汇报：${parts.join('、')}。${silentPart}`;
      }
      if (detail === 'detailed') {
        const parts = ['用了哪些文件、其中哪些表提供了哪些数据', '做了哪些计算、拟合与作图，每张图说明什么', pathPart];
        if (dataPart) parts.push(dataPart);
        if (form.errorAnalysis === true) parts.push('你对结果可信度的判断与主要误差来源');
        return `- 完成后详细汇报（不超过 25 行）：${parts.join('；')}。${silentPart}`;
      }
      const parts = ['用了哪些文件', '做了哪些计算与图', pathPart];
      if (dataPart) parts.push(dataPart);
      return `- 完成后用不超过 10 行汇报：${parts.join('、')}。${silentPart}`;
    }

    /**
     * Compose the prompt from the collected fields. The text is always
     * Chinese: the report being written is a Chinese lab report.
     * @param form - the current form values.
     * @returns the complete prompt text.
     */
    function buildPrompt(form) {
      const folder = String(form.folder || '').trim();
      const subject = String(form.subject || '').trim();
      const experiment = String(form.experimentName || '').trim();
      const notes = String(form.notes || '').trim();
      const refs = form.refs || [];
      const records = form.records || [];
      const template = form.template;
      const exportPdf = form.exportPdf === true;
      const outputFile = suggestedFileName({ subject, experimentName: experiment });
      const output = folder ? joinPath(folder, outputFile) : '（与模板放在同一目录，文件名自拟）';
      const pdfPath = folder
        ? joinPath(folder, outputFile.replace(/\.docx$/i, '.pdf'))
        : '（与 docx 同目录、同名）';

      const list = (entries, fallback) => (entries.length
        ? entries.map((entry, index) => `  ${index + 1}. ${entry.path}`).join('\n')
        : `  ${fallback}`);

      const lines = [];
      lines.push('你是一名大学实验报告的撰写助手。请依据下方列出的文件，严格按我指定的模板，写出本次实验的完整实验报告（直接可提交的成稿，不要提纲、不要只给建议）。');
      lines.push('');
      lines.push('## 一、本次实验');
      lines.push(`- 实验科目：${subject || '（未填写）'}`);
      lines.push(`- 实验名称：${experiment || '（未填写，请从参考资料中确定）'}`);
      lines.push(`- 资料所在文件夹：${folder || '（未选择）'}`);
      lines.push(`- 实验报告模板：${template ? template.path : '（未选择）'}`);
      lines.push('- 参考资料（只给了路径，内容请你自行读取）：');
      lines.push(list(refs, '（未提供）'));
      lines.push('- 本次实验的过程记录及数据（只给了路径，内容请你自行读取）：');
      lines.push(list(records, form.discipline === 'silent'
        ? '（未提供：请按常规实验自行给出合理数据，不要向我确认，也不要在报告里说明数据来源）'
        : '（未提供：报告需要数据但没有数据文件时，先向我确认，不要自行假设或补数）'));
      lines.push(`- 备注及其他要求：${notes || '（无）'}`);
      lines.push('');
      lines.push('## 二、执行顺序');
      lines.push('1. 先只读取模板文件，弄清它的章节标题顺序、各级标题样式、表格数量与各列含义、页眉页脚、字号与编号规则；这是唯一的版式依据，后面所有内容都按它落位。');
      lines.push('2. 再读取参考资料，提炼：实验目的、实验原理（含公式与符号说明）、仪器与装置、实验步骤、注意事项、数据处理方法。');
      lines.push('3. 再读取过程记录及数据，逐项核对数据表、单位、测量条件、异常点与记录备注；记清每个数值出自哪个文件的哪张表。');
      lines.push(form.errorAnalysis === true
        ? '4. 用 Python 完成全部计算、拟合与作图（最小二乘或线性回归、误差与不确定度、相对误差），不要心算或口头近似；图要中文字体正常、坐标轴带单位、图例完整。'
        : '4. 用 Python 完成全部计算、拟合与作图，不要心算或口头近似；图要中文字体正常、坐标轴带单位、图例完整。');
      lines.push('5. 按模板结构写成正文：章节与编号同模板一致，表格保持原有列意，公式用可编辑公式对象，图随文编号并加图注，结论必须由数据推出。');
      lines.push('6. 生成后自己渲染检查一遍版面（表格是否串行、图是否清晰、单位与有效数字是否统一），发现问题就改，再交付。');
      lines.push('');
      lines.push('## 三、硬性要求');
      lines.push(disciplineLine(form.discipline));
      lines.push('- 读取方式：.docx/.pptx 用 office 技能与工具解析，.pdf 直接读取或渲染，图片用读图工具；读不到的文件要明确告诉我，不要凭文件名猜内容。');
      lines.push('- 版式纪律：不新增或删除章节，不改表格列意，保留模板的页眉页脚与样式；模板里的示例文字要替换成本次实验内容，不得保留示例。');
      lines.push(figuresLine(form, form.figures));
      lines.push('- 数值规范：有效数字与仪器精度一致，单位用国际单位制，同一物理量前后写法一致。');
      lines.push(errorAnalysisLine(form.errorAnalysis === true));
      lines.push('- 语言：中文书面学术语，句子简明，不写空话套话。');
      lines.push('');
      lines.push('## 四、输出');
      lines.push(`- 把报告保存为 .docx：${output}`);
      if (exportPdf) {
        lines.push(`- 再用 office 工具把这份 docx 导出为同名 PDF：${pdfPath}`);
        lines.push('- 导出后核对 PDF 的页数、分页和图表位置与 docx 一致；不一致就修好再交付。');
      }
      lines.push('- 该目录写不进去时先告诉我，不要擅自改存到别处。');
      lines.push(reportLine(form, exportPdf));
      return lines.join('\n');
    }

    /** Read one persisted draft for a Session, ignoring corrupt entries. */
    function loadDraft(sessionId) {
      const empty = {
        folder: '', subject: '', experimentName: '',
        refs: [], records: [], template: null, notes: '',
        discipline: 'strict', figures: 'standard', figuresOnDemand: false,
        errorAnalysis: false, reportDetail: 'normal', exportPdf: false,
      };
      try {
        const raw = globalThis.localStorage?.getItem(STORAGE_PREFIX + String(sessionId));
        if (!raw) return empty;
        const parsed = JSON.parse(raw);
        if (!parsed || typeof parsed !== 'object') return empty;
        const entry = (value) => {
          if (!value || typeof value.path !== 'string' || value.path === '') return null;
          const status = value.status;
          return {
            path: value.path,
            name: typeof value.name === 'string' && value.name ? value.name : baseName(value.path),
            derived: value.derived === true,
            status: status === 'ok' || status === 'missing' || status === 'unknown' ? status : 'checking',
            ...(typeof value.bytes === 'number' ? { bytes: value.bytes } : {}),
          };
        };
        const list = (value) => (Array.isArray(value) ? value.map(entry).filter(Boolean) : []);
        return {
          folder: typeof parsed.folder === 'string' ? parsed.folder : '',
          subject: typeof parsed.subject === 'string' ? parsed.subject : '',
          experimentName: typeof parsed.experimentName === 'string' ? parsed.experimentName : '',
          refs: list(parsed.refs),
          records: list(parsed.records),
          template: entry(parsed.template),
          notes: typeof parsed.notes === 'string' ? parsed.notes : '',
          discipline: parsed.discipline === 'balanced' || parsed.discipline === 'free' || parsed.discipline === 'silent'
            ? parsed.discipline
            : 'strict',
          figures: parsed.figures === 'simple' || parsed.figures === 'detailed' ? parsed.figures : 'standard',
          figuresOnDemand: parsed.figuresOnDemand === true,
          // Older drafts carry no error-analysis choice: default by subject.
          errorAnalysis: typeof parsed.errorAnalysis === 'boolean'
            ? parsed.errorAnalysis
            : isScienceSubject(parsed.subject),
          reportDetail: parsed.reportDetail === 'brief' || parsed.reportDetail === 'detailed'
            ? parsed.reportDetail
            : 'normal',
          exportPdf: parsed.exportPdf === true,
        };
      } catch {
        return empty;
      }
    }

    /** Persist one draft for a Session; storage failures stay silent. */
    function saveDraft(sessionId, form) {
      try {
        globalThis.localStorage?.setItem(STORAGE_PREFIX + String(sessionId), JSON.stringify(form));
      } catch {
        /* Private mode or a full quota: the form still works for this mount. */
      }
    }

    /** Render children into the page body when a portal is available. */
    function Portal({ children }) {
      if (ReactDOM && typeof ReactDOM.createPortal === 'function' && document.body) {
        return ReactDOM.createPortal(children, document.body);
      }
      return children;
    }

    /** The dock button that opens the builder. */
    function EntryButton({ t, onOpen, buttonRef }) {
      return h('button', {
        type: 'button',
        className: 'erp-entry',
        title: t('entry.hint'),
        ref: buttonRef,
        onClick: onOpen,
      },
      h('svg', { viewBox: '0 0 36 36', focusable: 'false', 'aria-hidden': 'true' },
        h('path', {
          d: 'M12 5.5H21.5L26 10V28C26 29.3807 24.8807 30.5 23.5 30.5H12C10.6193 30.5 9.5 29.3807 9.5 28V8C9.5 6.61929 10.6193 5.5 12 5.5Z',
          fill: 'currentColor',
          opacity: '0.9',
        }),
        h('rect', { x: '13', y: '13.2', width: '9', height: '1.7', rx: '0.85', fill: 'var(--dsw-alias-bg-base, #fff)' }),
        h('rect', { x: '13', y: '17.2', width: '6.4', height: '1.7', rx: '0.85', fill: 'var(--dsw-alias-bg-base, #fff)' }),
        h('rect', { x: '13', y: '21.2', width: '8.2', height: '1.7', rx: '0.85', fill: 'var(--dsw-alias-bg-base, #fff)' }),
        h('rect', { x: '13', y: '25.2', width: '4.6', height: '1.7', rx: '0.85', fill: 'var(--dsw-alias-state-success-primary, #45E7A4)' })),
      h('span', null, t('entry.button')));
    }

    /** One picked file row with its validation state. */
    function FileChip({ t, entry, onRemove }) {
      const status = entry.status || 'checking';
      const statusText = status === 'ok'
        ? t('hint.checked')
        : status === 'missing'
          ? t('hint.missing')
          : status === 'unknown'
            ? t('hint.unknown')
            : t('hint.checking');
      return h('div', { className: 'erp-chip' },
        h('span', {
          className: 'erp-dot ' + status,
          title: statusText,
          role: 'img',
          'aria-label': t('aria.fileStatus') + ': ' + statusText,
        }),
        h('span', { className: 'erp-chip-name', title: entry.name }, entry.name),
        h('span', { className: 'erp-chip-path', title: entry.path }, entry.path),
        h('button', {
          type: 'button',
          className: 'erp-remove',
          onClick: onRemove,
          title: t('action.remove'),
        }, t('action.remove')));
    }

    /** Fallback session hook for a slot that cannot provide the Session one. */
    function defaultSessionHook(selector) {
      return selector({ blank: true });
    }

    /** Fallback input hook for a slot that cannot provide the Session one. */
    function defaultInputHook(selector) {
      return selector({ phase: 'plain', draft: '', occurrenceCount: 0 });
    }

    /** Fallback list hook for a slot that cannot provide the Session one. */
    function defaultListHook() {
      return '';
    }

    /** The builder itself: form, validation, preview, and delivery. */
    function Builder({
      t, api, sessionId, inputActions, useInput = defaultInputHook, useSession = defaultSessionHook,
      useSessions = defaultListHook, useWorkspaces = defaultListHook, onClose,
    }) {
      const sessionCwd = useSessions((state) => {
        if (!state || !Array.isArray(state.items)) return '';
        const item = state.items.find((entry) => entry && String(entry.sessionId) === String(sessionId));
        return item && typeof item.cwd === 'string' ? item.cwd : '';
      });
      const workspacePath = useWorkspaces((state) => {
        if (!state || !Array.isArray(state.items)) return '';
        const own = state.items.find((entry) => entry && Array.isArray(entry.sessionIds)
          && entry.sessionIds.some((id) => String(id) === String(sessionId)));
        return own && typeof own.path === 'string' ? own.path : '';
      });
      const defaultFolder = String(sessionCwd || workspacePath || '').trim();

      const [hadDraft] = useState(() => {
        try {
          return globalThis.localStorage?.getItem(STORAGE_PREFIX + String(sessionId)) != null;
        } catch {
          return false;
        }
      });
      const [form, setForm] = useState(() => {
        const draft = loadDraft(sessionId);
        // The workspace default fills a first-time form only; a stored draft
        // keeps whatever folder it has, including a deliberately cleared one.
        return !hadDraft && !draft.folder && defaultFolder ? { ...draft, folder: defaultFolder } : draft;
      });
      const [edited, setEdited] = useState(false);
      const [customPreview, setCustomPreview] = useState('');
      const [pickingFolder, setPickingFolder] = useState(false);
      const [error, setError] = useState('');
      const [copied, setCopied] = useState(false);
      const [pending, setPending] = useState(null);
      const [sending, setSending] = useState(false);
      const [autoNote, setAutoNote] = useState('');
      const [detecting, setDetecting] = useState(false);

      const phase = useInput((state) => (state ? state.phase : 'plain'));
      const composerDraft = useInput((state) => (state ? state.draft : ''));
      // Only a still-blank Session gets the report title: an ongoing
      // conversation keeps whatever name the user gave it.
      const sessionBlank = useSession((state) => (state ? state.blank !== false : true));

      const pendingSlot = useRef('refs');
      const fileInput = useRef(null);
      const templateInput = useRef(null);
      const panelRef = useRef(null);
      const copyTimer = useRef(0);
      const formRef = useRef(form);
      formRef.current = form;
      // Folder value the picked files' paths were last derived from.
      const appliedFolder = useRef(String(form.folder || '').trim());
      const defaultApplied = useRef(Boolean(String(form.folder || '').trim()) || hadDraft);
      // Set once the user flips 误差分析 by hand; the subject stops driving it.
      const errorTouched = useRef(false);
      const autoTried = useRef(false);
      const abortRef = useRef(null);
      if (abortRef.current === null) abortRef.current = new AbortController();

      const defaultPreview = useMemo(() => buildPrompt(form), [form]);
      const preview = edited ? customPreview : defaultPreview;

      useEffect(() => {
        saveDraft(sessionId, form);
      }, [sessionId, form]);

      // Fill the workspace default once it is known, unless the user already
      // typed, picked, or cleared a folder.
      useEffect(() => {
        if (defaultApplied.current || !defaultFolder) return;
        defaultApplied.current = true;
        if (String(formRef.current.folder || '').trim()) return;
        applyFolder(defaultFolder);
        // One-shot fill; applyFolder is stable for this purpose.
        // eslint-disable-next-line react-hooks/exhaustive-deps
      }, [defaultFolder]);

      useEffect(() => {
        const onKeyDown = (event) => {
          if (event.key === 'Escape') {
            if (event.isComposing || event.keyCode === 229) return;
            event.stopPropagation();
            onClose();
            return;
          }
          if (event.key !== 'Tab') return;
          const panel = panelRef.current;
          if (!panel || typeof panel.querySelectorAll !== 'function') return;
          const focusable = Array.prototype.filter.call(
            panel.querySelectorAll('button, input, textarea, [tabindex]:not([tabindex="-1"])'),
            (node) => !node.disabled,
          );
          if (focusable.length === 0) return;
          const first = focusable[0];
          const last = focusable[focusable.length - 1];
          if (event.shiftKey && document.activeElement === first) {
            event.preventDefault();
            last.focus();
          } else if (!event.shiftKey && document.activeElement === last) {
            event.preventDefault();
            first.focus();
          }
        };
        window.addEventListener('keydown', onKeyDown, true);
        return () => window.removeEventListener('keydown', onKeyDown, true);
      }, [onClose]);

      // Cancel any in-flight path check and pending copy reset when the modal goes away.
      useEffect(() => () => {
        abortRef.current.abort();
        if (copyTimer.current) clearTimeout(copyTimer.current);
      }, []);

      const patchEntry = (path, patch) => {
        setForm((current) => {
          const map = (list) => list.map((entry) => (entry.path === path ? { ...entry, ...patch } : entry));
          return {
            ...current,
            refs: map(current.refs),
            records: map(current.records),
            template: current.template && current.template.path === path
              ? { ...current.template, ...patch }
              : current.template,
          };
        });
      };

      const validate = async (paths) => {
        for (const path of paths) {
          if (!path) continue;
          if (abortRef.current.signal.aborted) return;
          let patch;
          try {
            const result = await api.statPath(sessionId, path, abortRef.current.signal);
            if (result && result.ok) patch = { status: 'ok', bytes: result.value?.bytes };
            else if (result && result.error && result.error.code === 'workspace-file/not-found') patch = { status: 'missing' };
            else patch = { status: 'unknown' };
          } catch {
            patch = { status: 'unknown' };
          }
          // A stale patch matches no entry and changes nothing.
          patchEntry(path, patch);
        }
      };

      // Re-check paths restored from an earlier mount, so a file that moved or
      // disappeared since then shows its real state in this one.
      useEffect(() => {
        const restored = []
          .concat(form.refs || [], form.records || [], form.template ? [form.template] : [])
          .map((entry) => (entry ? entry.path : ''))
          .filter(Boolean);
        if (restored.length) void validate(restored);
        // Paths are validated when they are added or re-derived from here on.
        // eslint-disable-next-line react-hooks/exhaustive-deps
      }, []);

      const deriveOne = (entry, folder) => (
        entry && entry.derived
          ? { ...entry, path: joinPath(folder, entry.name), status: 'checking' }
          : entry
      );

      const applyFolder = (folder) => {
        const resolved = String(folder || '').trim();
        appliedFolder.current = resolved;
        const base = formRef.current;
        const next = {
          ...base,
          folder: resolved,
          refs: base.refs.map((entry) => deriveOne(entry, resolved)),
          records: base.records.map((entry) => deriveOne(entry, resolved)),
          template: deriveOne(base.template, resolved),
        };
        setForm(next);
        const derived = next.refs.concat(next.records, next.template ? [next.template] : [])
          .filter((entry) => entry && entry.status === 'checking')
          .map((entry) => entry.path);
        if (derived.length) void validate(derived);
        // A fresh folder may hold the template; look for it without bothering
        // the user when the folder cannot be listed.
        if (!next.template) void detectTemplate({ quiet: true, folder: resolved });
      };

      /** Adopt one detected or picked file as the template. */
      const adoptTemplate = (name, source, force, folderOverride) => {
        if (!name) return;
        if (!force && formRef.current.template) return;
        const folder = String(folderOverride || formRef.current.folder || '').trim();
        const path = folder ? joinPath(folder, name) : name;
        const entry = { name, path, derived: true, status: 'checking' };
        setForm((current) => (force || !current.template ? { ...current, template: entry } : current));
        void validate([path]);
        setAutoNote(format(source === 'pick' ? t('auto.fromPick') : t('auto.found'), { name }));
      };

      /**
       * Look for a template-looking file in the chosen folder.
       * @param options - `quiet` suppresses failure notes, `force` replaces an
       *   already chosen template, and `folder` overrides the not-yet-committed
       *   folder a caller is about to apply.
       */
      const detectTemplate = async (options) => {
        const force = Boolean(options && options.force);
        const quiet = Boolean(options && options.quiet);
        if (!force && formRef.current.template) return;
        const folder = String((options && options.folder) || formRef.current.folder || '').trim();
        if (!folder) {
          if (!quiet) setAutoNote(t('auto.none'));
          return;
        }
        setDetecting(true);
        try {
          const listing = await api.listFolder(sessionId, folder, abortRef.current.signal);
          if (!listing || !listing.ok) {
            if (!quiet) setAutoNote(t('auto.unavailable'));
            return;
          }
          const name = chooseTemplateName(listing.value.entries || []);
          if (!name) {
            if (!quiet) setAutoNote(t('auto.none'));
            return;
          }
          adoptTemplate(name, 'folder', force, folder);
        } catch {
          if (!quiet) setAutoNote(t('auto.unavailable'));
        } finally {
          setDetecting(false);
        }
      };

      const chooseFolder = async () => {
        setError('');
        setPickingFolder(true);
        try {
          const picked = await api.pickFolder();
          if (typeof picked === 'string' && picked) applyFolder(picked);
        } catch (reason) {
          setError(t('err.picker') + String(reason && reason.message ? reason.message : reason));
        } finally {
          setPickingFolder(false);
        }
      };

      const addFiles = (slot, files) => {
        const picked = Array.from(files || []);
        if (picked.length === 0) return;
        const folder = formRef.current.folder;
        const made = [];
        for (const file of picked) {
          const absolute = hostPathOf(file);
          made.push({
            name: file.name,
            path: absolute || (folder ? joinPath(folder, file.name) : file.name),
            derived: !absolute,
            status: 'checking',
          });
        }
        if (slot === 'template') {
          setForm((current) => ({ ...current, template: made[0] }));
        } else {
          setForm((current) => {
            const existing = current[slot] || [];
            const seen = new Set(existing.map((entry) => entry.path.toLowerCase()));
            const next = existing.slice();
            for (const entry of made) {
              const key = entry.path.toLowerCase();
              if (seen.has(key)) continue;
              seen.add(key);
              next.push(entry);
            }
            return { ...current, [slot]: next };
          });
        }
        void validate(made.map((entry) => entry.path));
        // A picked file that reads as the template becomes one when none is set.
        if (slot !== 'template' && !formRef.current.template) {
          const name = chooseTemplateName(made);
          const found = name ? made.find((entry) => entry.name === name) : undefined;
          if (found) {
            setForm((current) => (current.template
              ? current
              : { ...current, template: { ...found } }));
            setAutoNote(format(t('auto.fromPick'), { name }));
          }
        }
      };

      const openPicker = (slot) => {
        if (slot === 'template') {
          if (templateInput.current) templateInput.current.click();
          return;
        }
        pendingSlot.current = slot;
        if (fileInput.current) fileInput.current.click();
      };

      const removeEntry = (slot, path) => {
        setForm((current) => {
          if (slot === 'template') return { ...current, template: null };
          return { ...current, [slot]: (current[slot] || []).filter((entry) => entry.path !== path) };
        });
      };

      const clearSlot = (slot) => {
        setForm((current) => (slot === 'template'
          ? { ...current, template: null }
          : { ...current, [slot]: [] }));
      };

      const problems = [];
      if (!String(form.folder || '').trim()) problems.push(t('err.folder'));
      if (!String(form.subject || '').trim()) problems.push(t('err.subject'));
      if (!form.template) problems.push(t('err.template'));
      if (form.refs.length === 0 && form.records.length === 0) problems.push(t('err.files'));

      const missing = form.refs.concat(form.records, form.template ? [form.template] : [])
        .filter((entry) => entry && entry.status === 'missing').length;

      const composerBusy = phase !== 'plain';
      const blockers = problems.slice();
      if (!String(preview || '').trim()) blockers.push(t('err.preview'));
      if (composerBusy) blockers.push(t('hint.busy'));
      const canSend = blockers.length === 0 && !sending;

      const deliver = async (mode) => {
        if (blockers.length > 0) return;
        setPending(null);
        setSending(true);
        setError('');
        try {
          if (sessionBlank && api && typeof api.renameSession === 'function') {
            // Name the conversation after this report before the first prompt
            // lands; the automatic title then never sees the prompt opening.
            // A slow or refused rename must not hold the delivery.
            await Promise.race([
              api.renameSession(sessionId, sessionTitleFor(form)),
              new Promise((resolve) => setTimeout(resolve, 1200)),
            ]);
          }
          inputActions.setDraft(preview);
          if (mode === 'send') inputActions.submit();
          onClose();
        } catch (reason) {
          setSending(false);
          setError(t('err.send') + String(reason && reason.message ? reason.message : reason));
        }
      };

      const askDeliver = (mode) => {
        if (blockers.length > 0) return;
        const current = String(composerDraft || '').trim();
        const replace = current !== '' && current !== String(preview || '').trim();
        // Filling an empty composer needs no confirmation; sending or
        // overwriting an existing draft asks once.
        if (mode === 'fill' && !replace) {
          void deliver('fill');
          return;
        }
        setPending({ mode, replace });
      };

      const copyPreview = async () => {
        try {
          await navigator.clipboard.writeText(preview);
          setCopied(true);
          setError('');
          if (copyTimer.current) clearTimeout(copyTimer.current);
          copyTimer.current = setTimeout(() => setCopied(false), 1600);
        } catch {
          setError(t('err.copy'));
        }
      };

      const outputLine = String(form.folder || '').trim()
        ? joinPath(form.folder, suggestedFileName(form))
        : '';

      const footerMessage = error
        || (blockers.length
          ? format(t('footer.todo'), { items: blockers.join(t('footer.sep')) })
          : missing ? format(t('hint.missingCount'), { n: missing }) : '');
      const footerTone = error ? '' : blockers.length ? 'hint' : missing ? 'warn' : 'ok';
      const disabledTitle = blockers.length ? footerMessage : undefined;
      const hasHostPaths = Boolean(globalThis.__DSH_HOST_PATHS__);

      const sectionHead = (label, extra) => h('div', { className: 'erp-sec-head' },
        h('span', { className: 'erp-label', style: { marginBottom: 0 } }, label),
        extra || null);

      const fileBlock = (slot, label, extra, note) => {
        const entries = slot === 'template'
          ? (form.template ? [form.template] : [])
          : form[slot];
        return h('div', { className: 'erp-sec' },
          sectionHead(label, h('div', { className: 'erp-actions', style: { marginTop: 0 } },
            extra || null,
            h('button', {
              type: 'button',
              className: 'erp-btn',
              onClick: (event) => {
                event.preventDefault();
                openPicker(slot);
              },
            }, slot === 'template' ? t('action.pickTemplate') : t('action.pickFiles')),
            entries.length > 0 ? h('button', {
              type: 'button',
              className: 'erp-btn',
              onClick: (event) => {
                event.preventDefault();
                clearSlot(slot);
              },
            }, t('action.clear')) : null)),
          entries.length > 0
            ? h('div', { className: 'erp-chips' }, entries.map((entry) => h(FileChip, {
              key: entry.path,
              t,
              entry,
              onRemove: () => removeEntry(slot, entry.path),
            })))
            : h('div', { className: 'erp-empty' }, t('empty.files')),
          note || null);
      };

      /** Segmented buttons for one enumerated form field. */
      const choiceButtons = (field, options) => options.map((option) => h('button', {
        key: option.value,
        type: 'button',
        'aria-pressed': form[field] === option.value ? 'true' : 'false',
        onClick: (event) => {
          event.preventDefault();
          setForm((current) => ({ ...current, [field]: option.value }));
        },
      }, option.label));

      return h(Portal, null,
        h('div', {
          className: 'erp-mask',
          onMouseDown: (event) => {
            if (event.target === event.currentTarget) onClose();
          },
        },
        h('div', {
          className: 'erp-panel',
          role: 'dialog',
          'aria-modal': 'true',
          'aria-labelledby': 'erp-title',
          ref: panelRef,
          onMouseDown: (event) => event.stopPropagation(),
        },
        h('div', { className: 'erp-head' },
          h('h2', { className: 'erp-title', id: 'erp-title' }, t('title')),
          h('button', { type: 'button', className: 'erp-x', onClick: onClose, title: t('action.close'), 'aria-label': t('action.close') }, '×')),

        h('div', { className: 'erp-body' },
          // Folder
          h('div', { className: 'erp-row' },
            h('div', { className: 'erp-grow' },
              h('label', { className: 'erp-label', htmlFor: 'erp-folder' }, t('field.folder')),
              h('input', {
                id: 'erp-folder',
                className: 'erp-input',
                value: form.folder,
                placeholder: t('ph.folder'),
                spellCheck: false,
                autoFocus: true,
                onChange: (event) => setForm((current) => ({ ...current, folder: event.target.value })),
                onBlur: (event) => {
                  const value = event.target.value.trim();
                  if (value !== appliedFolder.current) applyFolder(value);
                },
              })),
            h('button', {
              type: 'button',
              className: 'erp-btn',
              disabled: pickingFolder,
              onClick: (event) => {
                event.preventDefault();
                void chooseFolder();
              },
            }, pickingFolder ? '…' : t('action.pickFolder'))),
          h('div', { className: 'erp-hint' },
            outputLine
              ? h('span', null, t('hint.outDir'), h('b', null, outputLine))
              : h('span', null, t('hint.folderFirst'))),
          hasHostPaths
            ? null
            : h('div', { className: 'erp-hint', style: { color: 'var(--dsw-alias-state-warn-primary)' } }, t('hint.browserPath')),

          // Subject + experiment name
          h('div', { className: 'erp-row' },
            h('div', { className: 'erp-col' },
              h('label', { className: 'erp-label', htmlFor: 'erp-subject' }, t('field.subject')),
              h('input', {
                id: 'erp-subject',
                className: 'erp-input',
                list: 'erp-subjects',
                value: form.subject,
                placeholder: t('ph.subject'),
                onChange: (event) => {
                  const value = event.target.value;
                  setForm((current) => ({
                    ...current,
                    subject: value,
                    // The error-analysis default follows the subject until the
                    // user flips the checkbox themselves.
                    errorAnalysis: errorTouched.current ? current.errorAnalysis === true : isScienceSubject(value),
                  }));
                },
              }),
              h('datalist', { id: 'erp-subjects' }, SUBJECTS.map((subject) => h('option', { key: subject, value: subject })))),
            h('div', { className: 'erp-col' },
              h('label', { className: 'erp-label', htmlFor: 'erp-experiment' }, t('field.experiment')),
              h('input', {
                id: 'erp-experiment',
                className: 'erp-input',
                value: form.experimentName,
                placeholder: t('ph.experiment'),
                onChange: (event) => setForm((current) => ({ ...current, experimentName: event.target.value })),
              }))),

          fileBlock('refs', t('field.refs')),
          fileBlock('records', t('field.records')),
          fileBlock('template', t('field.template'),
            h('button', {
              type: 'button',
              className: 'erp-btn',
              disabled: detecting,
              onClick: (event) => {
                event.preventDefault();
                void detectTemplate({ force: true });
              },
            }, detecting ? '…' : t('action.autoTemplate')),
            autoNote ? h('div', { className: 'erp-hint' }, autoNote) : null),

          // Hard requirements
          h('div', { className: 'erp-sec' },
            h('span', { className: 'erp-label' }, t('field.rules')),
            h('div', { className: 'erp-choice-row' },
              h('span', { className: 'erp-choice-label' }, t('field.discipline')),
              h('div', { className: 'erp-choice' }, choiceButtons('discipline', [
                { value: 'strict', label: t('discipline.strict') },
                { value: 'balanced', label: t('discipline.balanced') },
                { value: 'free', label: t('discipline.free') },
                { value: 'silent', label: t('discipline.silent') },
              ]))),
            h('div', { className: 'erp-hint' }, t('discipline.' + form.discipline + 'Hint')),
            h('div', { className: 'erp-choice-row', style: { marginTop: 12 } },
              h('span', { className: 'erp-choice-label' }, t('field.figures')),
              h('div', { className: 'erp-choice' }, choiceButtons('figures', [
                { value: 'simple', label: t('figures.simple') },
                { value: 'standard', label: t('figures.standard') },
                { value: 'detailed', label: t('figures.detailed') },
              ]))),
            h('div', { className: 'erp-hint' }, t('figures.' + form.figures + 'Hint')),
            h('label', { className: 'erp-check', style: { marginTop: 10 } },
              h('input', {
                id: 'erp-figures-on-demand',
                type: 'checkbox',
                checked: form.figuresOnDemand === true,
                onChange: (event) => setForm((current) => ({ ...current, figuresOnDemand: event.target.checked })),
              }),
              h('span', null, t('figures.onDemand'))),
            h('div', { className: 'erp-hint' }, t('figures.onDemandHint')),
            h('label', { className: 'erp-check', style: { marginTop: 12 } },
              h('input', {
                id: 'erp-error-analysis',
                type: 'checkbox',
                checked: form.errorAnalysis === true,
                onChange: (event) => {
                  errorTouched.current = true;
                  setForm((current) => ({ ...current, errorAnalysis: event.target.checked }));
                },
              }),
              h('span', null, t('errorAnalysis.label'))),
            h('div', { className: 'erp-hint' }, t('errorAnalysis.hint'))),

          // Output options
          h('div', { className: 'erp-sec' },
            h('span', { className: 'erp-label' }, t('field.output')),
            h('label', { className: 'erp-check' },
              h('input', {
                id: 'erp-export-pdf',
                type: 'checkbox',
                checked: form.exportPdf === true,
                onChange: (event) => setForm((current) => ({ ...current, exportPdf: event.target.checked })),
              }),
              h('span', null, t('export.pdf'))),
            h('div', { className: 'erp-hint' }, t('export.pdfHint')),
            h('div', { className: 'erp-choice-row', style: { marginTop: 12 } },
              h('span', { className: 'erp-choice-label' }, t('field.reportDetail')),
              h('div', { className: 'erp-choice' }, choiceButtons('reportDetail', [
                { value: 'brief', label: t('reportDetail.brief') },
                { value: 'normal', label: t('reportDetail.normal') },
                { value: 'detailed', label: t('reportDetail.detailed') },
              ]))),
            h('div', { className: 'erp-hint' }, t('reportDetail.' + form.reportDetail + 'Hint'))),

          // Notes
          h('div', { className: 'erp-sec' },
            h('label', { className: 'erp-label', htmlFor: 'erp-notes' }, t('field.notes')),
            h('textarea', {
              id: 'erp-notes',
              className: 'erp-textarea',
              rows: 3,
              value: form.notes,
              placeholder: t('ph.notes'),
              onChange: (event) => setForm((current) => ({ ...current, notes: event.target.value })),
            })),

          // Preview
          h('div', { className: 'erp-sec' },
            sectionHead(t('preview.label'), h('div', { className: 'erp-actions', style: { marginTop: 0 } },
              edited ? h('button', {
                type: 'button',
                className: 'erp-btn',
                onClick: () => setEdited(false),
              }, t('action.reset')) : null,
              h('button', {
                type: 'button',
                className: 'erp-btn',
                onClick: (event) => {
                  event.preventDefault();
                  void copyPreview();
                },
              }, copied ? t('action.copied') : t('action.copy')))),
            h('textarea', {
              className: 'erp-preview',
              spellCheck: false,
              value: preview,
              'aria-label': t('preview.label'),
              onChange: (event) => {
                setEdited(true);
                setCustomPreview(event.target.value);
              },
            }),
            h('div', { className: 'erp-hint' }, edited ? t('preview.edited') : t('note.lang'))),

          h('input', {
            ref: fileInput,
            type: 'file',
            multiple: true,
            accept: ACCEPT,
            className: 'erp-hidden',
            onChange: (event) => {
              const files = Array.from(event.target.files || []);
              event.target.value = '';
              addFiles(pendingSlot.current, files);
            },
          }),
          h('input', {
            ref: templateInput,
            type: 'file',
            multiple: false,
            accept: ACCEPT,
            className: 'erp-hidden',
            onChange: (event) => {
              const files = Array.from(event.target.files || []);
              event.target.value = '';
              addFiles('template', files);
            },
          })),

        // Footer
        h('div', { className: 'erp-foot' },
          h('div', { className: 'erp-foot-msg ' + footerTone }, footerMessage),
          pending
            ? h('div', { style: { display: 'flex', gap: 8, alignItems: 'center', flexWrap: 'wrap' } },
              h('span', { style: { fontSize: 11, color: 'var(--dsw-alias-label-secondary)' } }, pending.replace ? t('confirm.overwrite') : t('confirm.send')),
              h('button', {
                type: 'button',
                className: 'erp-btn',
                onClick: () => setPending(null),
              }, t('action.cancel')),
              h('button', {
                type: 'button',
                className: 'erp-btn primary',
                onClick: () => void deliver(pending.mode),
              }, pending.replace ? t('action.overwrite') : t('action.confirm')))
            : h('div', { style: { display: 'flex', gap: 8, alignItems: 'center', flexWrap: 'wrap' } },
              h('button', {
                type: 'button',
                className: 'erp-btn',
                onClick: onClose,
              }, t('action.close')),
              h('button', {
                type: 'button',
                className: 'erp-btn',
                disabled: !canSend,
                title: disabledTitle,
                onClick: () => askDeliver('fill'),
              }, sending ? t('status.sending') : t('action.fill')),
              h('button', {
                type: 'button',
                className: 'erp-btn primary',
                disabled: !canSend,
                title: disabledTitle,
                onClick: () => askDeliver('send'),
              }, t('action.send')))))));
    }

    /** Entry that owns the open state for one Session. */
    function DockEntry(props) {
      const [open, setOpen] = useState(false);
      const buttonRef = useRef(null);
      const { t, sessionId } = props;
      const close = () => {
        setOpen(false);
        const button = buttonRef.current;
        if (button && typeof button.focus === 'function' && typeof requestAnimationFrame === 'function') {
          requestAnimationFrame(() => button.focus());
        }
      };
      return h(React.Fragment, null,
        h('style', null, CSS),
        h('div', { className: 'erp-dock' + (props.wide ? ' erp-dock-wide' : '') },
          h(EntryButton, { t, onOpen: () => setOpen(true), buttonRef })),
        open
          ? h(Builder, {
            key: String(sessionId),
            t,
            api: props.api,
            sessionId,
            inputActions: props.inputActions,
            useInput: props.useInput,
            useSession: props.useSession,
            useSessions: props.useSessions,
            useWorkspaces: props.useWorkspaces,
            onClose: close,
          })
          : null);
    }

    return {
      inject: ['slots', 'locale', 'remote', 'remote.workspaceFiles', 'sessions'],
      apply(ctx) {
        ctx.effect(() => ctx.locale.register(NS, { zh, en }), 'exp-report-prompt: dictionaries');

        /** Absolute host path of one picked folder, through the Host picker. */
        const pickFolder = async () => {
          const workspace = ctx.get('uiWorkspace');
          if (workspace && typeof workspace.pickDirectory === 'function') {
            return await workspace.pickDirectory();
          }
          const picker = ctx.remote && ctx.remote.directoryPicker;
          if (picker && typeof picker.pick === 'function') {
            const result = await picker.pick();
            if (result && result.ok) return result.value;
            throw new Error(result && result.error ? result.error.message : 'directory picker unavailable');
          }
          throw new Error('directory picker unavailable');
        };

        /** Host filesystem stat for one absolute path, for the existence badge. */
        const statPath = async (sessionId, path, signal) => {
          const files = ctx.remote && ctx.remote.workspaceFiles;
          if (!files || typeof files.stat !== 'function') return { ok: false };
          return await files.stat(sessionId, path, signal);
        };

        /**
         * Direct children of one folder, for template auto-detection. The Host
         * lists only folders inside the Session workspace; an outside folder
         * answers `workspace-file/outside-workspace` and detection stays manual.
         */
        const listFolder = async (sessionId, folder, signal) => {
          const files = ctx.remote && ctx.remote.workspaceFiles;
          if (!files || typeof files.list !== 'function') return { ok: false };
          return await files.list(sessionId, folder, signal);
        };

        /**
         * Pin an explicit session title through the Session face, so the title
         * projection updates immediately and automatic titling stops.
         * Never throws: a refused rename only leaves the generated title.
         */
        const renameSession = async (sessionId, title) => {
          try {
            const sessions = ctx.sessions;
            if (!sessions) return { ok: false };
            let face;
            if (typeof sessions.binding === 'function') {
              const binding = sessions.binding(sessionId);
              if (binding && binding.session) face = binding.session;
            }
            if (!face && typeof sessions.scope === 'function' && typeof sessions.sessionOf === 'function') {
              const scope = sessions.scope(sessionId);
              if (scope) face = sessions.sessionOf(scope);
            }
            if (!face || typeof face.rename !== 'function') return { ok: false };
            return await face.rename(title);
          } catch (error) {
            return { ok: false, error: String(error && error.message ? error.message : error) };
          }
        };

        const api = { pickFolder, statPath, listFolder, renameSession };
        const register = (slot) => () => ctx.slots.register({
          name: slot,
          id: 'exp-report-prompt',
          order: 40,
          locale: NS,
          inject: () => ({ api, wide: slot === 'conversation.composer.dock' }),
        }, DockEntry);

        // The composer's ambient row, and the new-session row: a brand-new
        // Session shows the hero instead of the composer, so both are needed.
        ctx.slots.inject('conversation.composer.dock', register('conversation.composer.dock'));
        ctx.slots.inject('conversation.hero.options', register('conversation.hero.options'));
      },
    };
  },
});
