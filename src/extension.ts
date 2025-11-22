import * as vscode from 'vscode';
import * as fs from 'fs';

export function activate(context: vscode.ExtensionContext) {
  const disposable = vscode.commands.registerCommand(
    'kreenshot.capture',
    () => {
      const editor = vscode.window.activeTextEditor;
      if (!editor) {
        vscode.window.showErrorMessage('Kreenshot: No active text editor found.');
        return;
      }

      const text = editor.document.getText(editor.selection);
      const language = editor.document.languageId;
      if (!text) {
        vscode.window.showInformationMessage('Kreenshot: Please select some code first.');
        return;
      }

      const themeKind = vscode.window.activeColorTheme.kind;
      const isDark = themeKind === vscode.ColorThemeKind.Dark || themeKind === vscode.ColorThemeKind.HighContrast;
      const config = vscode.workspace.getConfiguration('kreenshot');
      
      const themeOptions = {
        'Auto (Match VS Code)': 'auto',
        'Atom One Dark': 'atom-one-dark',
        'Dracula': 'dracula',
        'GitHub Dark': 'github-dark',
        'GitHub Light': 'github',
        'Monokai': 'monokai',
        'VS Code Dark': 'vs2015',
        'VS Code Light': 'vs',
        'Solarized Dark': 'solarized-dark',
        'Solarized Light': 'solarized-light',
        'Nord': 'nord'
      };

      const settings = {
        padding: config.get<number>('defaultPadding', 40),
        backgroundColor: config.get<string>('backgroundColor', '#78ffd6'),
        showControls: config.get<boolean>('showWindowControls', true),
        showShadow: config.get<boolean>('showShadow', true),
        outline: config.get<boolean>('outline', false),
        syntaxTheme: config.get<string>('syntaxTheme', 'auto'),
        themeOptions: themeOptions,
        isDark: isDark
      };

      const panel = vscode.window.createWebviewPanel(
        'kreenshot.preview',
        'Kreenshot Preview',
        vscode.ViewColumn.Beside,
        { 
            enableScripts: true,
            localResourceRoots: [vscode.Uri.joinPath(context.extensionUri, 'media')]
        }
      );

      panel.webview.html = getWebviewContent(text, language, settings, panel.webview, context.extensionUri);

      panel.webview.onDidReceiveMessage(async (message: any) => {
        if (message.command === 'updateSetting') {
            const config = vscode.workspace.getConfiguration('kreenshot');
            await config.update(message.setting, message.value, vscode.ConfigurationTarget.Global);
        }
        else if (message.command === 'savePng') {
          const base64Data = message.data.replace(/^data:image\/png;base64,/, '');
          const uri = await vscode.window.showSaveDialog({
            filters: { Images: ['png'] },
            defaultUri: vscode.Uri.file('snippet.png'),
          });
          if (uri) {
            fs.writeFile(uri.fsPath, base64Data, 'base64', (err) => {
              if (err) vscode.window.showErrorMessage('Kreenshot: Failed to save PNG.');
              else vscode.window.showInformationMessage('Kreenshot: PNG Saved!');
            });
          }
        } 
        else if (message.command === 'copySuccess') {
            vscode.window.showInformationMessage('Kreenshot: Image copied to clipboard!');
        }
        else if (message.command === 'openTwitter') {
            vscode.window.showInformationMessage('Image copied! Paste it into Twitter.');
            vscode.env.openExternal(vscode.Uri.parse(`https://twitter.com/intent/tweet?text=Check%20out%20my%20code%20snippet!`));
        }
      });
    }
  );
  context.subscriptions.push(disposable);
}

function getWebviewContent(
    code: string, 
    language: string, 
    settings: any, 
    webview: vscode.Webview, 
    extensionUri: vscode.Uri
) {
  const safeCode = code.replace(/</g, '&lt;').replace(/>/g, '&gt;');
  
  const scriptUri = webview.asWebviewUri(vscode.Uri.joinPath(extensionUri, 'media', 'highlight.min.js'));
  const html2canvasUri = webview.asWebviewUri(vscode.Uri.joinPath(extensionUri, 'media', 'html2canvas.min.js'));
  const stylesFolderUri = webview.asWebviewUri(vscode.Uri.joinPath(extensionUri, 'media', 'styles'));

  let activeThemeFile = settings.syntaxTheme;
  if (activeThemeFile === 'auto') {
      activeThemeFile = settings.isDark ? 'vs2015' : 'vs';
  }
  
  const initialThemeUri = `${stylesFolderUri}/${activeThemeFile}.min.css`;

  const shadowStyle = settings.showShadow ? 'box-shadow: 0 20px 60px rgba(0,0,0,0.55);' : 'box-shadow: none;';
  const outlineStyle = settings.outline ? 'border: 1px solid rgba(255,255,255,0.2);' : 'border: none;';
  const headerDisplay = settings.showControls ? 'flex' : 'none';
  const initialBg = settings.padding === 0 ? 'transparent' : settings.backgroundColor;

  const optionsHtml = Object.keys(settings.themeOptions).map(name => {
      const val = settings.themeOptions[name];
      const selected = val === settings.syntaxTheme ? 'selected' : '';
      return `<option value="${val}" ${selected}>${name}</option>`;
  }).join('');

  return `<!DOCTYPE html>
<html lang="en">
<head>
    <meta charset="UTF-8">
    <meta http-equiv="Content-Security-Policy" content="default-src 'none'; img-src ${webview.cspSource} blob: data:; style-src ${webview.cspSource} 'unsafe-inline'; script-src ${webview.cspSource} 'unsafe-inline';">
    
    <link id="theme-css" rel="stylesheet" href="${initialThemeUri}">
    
    <script src="${scriptUri}"></script>
    <script src="${html2canvasUri}"></script>
    
    <style>
        :root {
            --bg: var(--vscode-editor-background);
            --fg: var(--vscode-editor-foreground);
            --menu-bg: var(--vscode-menu-background);
            --menu-fg: var(--vscode-menu-foreground);
            --menu-border: var(--vscode-menu-border, #454545);
            --input-bg: var(--vscode-input-background);
            --input-border: var(--vscode-input-border);
            --btn-bg: var(--vscode-button-background);
            --btn-fg: var(--vscode-button-foreground);
            --btn-hover: var(--vscode-button-hoverBackground);
            --sec-btn-bg: var(--vscode-button-secondaryBackground);
            --sec-btn-fg: var(--vscode-button-secondaryForeground);
            --sec-btn-hover: var(--vscode-button-secondaryHoverBackground);
            --icon-hover: var(--vscode-toolbar-hoverBackground);
        }

        body { 
            background-color: var(--bg); color: var(--fg);
            margin: 0; padding: 0; font-family: var(--vscode-font-family); 
            display: flex; flex-direction: column; align-items: center; justify-content: center;
            height: 100vh; overflow: hidden; user-select: none;
        }

        .toolbar { 
            position: fixed; top: 15px; right: 20px; z-index: 100; 
            display: flex; gap: 8px;
        }
        .icon-btn {
            background: transparent; border: none; color: var(--fg);
            width: 32px; height: 32px; border-radius: 4px; cursor: pointer;
            display: flex; align-items: center; justify-content: center;
            transition: background 0.2s;
        }
        .icon-btn:hover { background: var(--icon-hover); }
        .icon-btn svg { width: 20px; height: 20px; fill: currentColor; }

        .settings-menu {
            position: fixed; top: 55px; right: 20px;
            background: var(--menu-bg); color: var(--menu-fg);
            border: 1px solid var(--menu-border);
            box-shadow: 0 4px 12px rgba(0,0,0,0.4);
            padding: 12px; border-radius: 4px;
            display: none; flex-direction: column; gap: 12px;
            width: 220px; z-index: 99;
        }
        .settings-menu.open { display: flex; }
        .menu-item { display: flex; flex-direction: column; gap: 6px; font-size: 12px; }
        .menu-row { display: flex; justify-content: space-between; align-items: center; font-size: 12px; }

        input[type="range"] { width: 100%; height: 4px; accent-color: var(--btn-bg); }
        input[type="color"] { width: 100%; height: 25px; border: 1px solid var(--input-border); background: var(--input-bg); cursor: pointer; padding: 2px; }
        input[type="checkbox"] { accent-color: var(--btn-bg); }
        select { width: 100%; padding: 4px; background: var(--input-bg); color: var(--fg); border: 1px solid var(--input-border); border-radius: 2px; outline: none; }

        #bg-wrapper {
            display: inline-block;
            background: ${initialBg}; 
            padding: ${settings.padding}px;
            transition: padding 0.2s ease, background 0.2s ease;
        }

        #window { 
            background-color: #282c34; border-radius: 8px; 
            overflow: hidden; min-width: 400px; 
            ${shadowStyle}
            ${outlineStyle}
        }
        
        .hljs { padding: 20px 24px !important; font-family: 'Consolas', monospace; font-size: 14px; display: block; }
        pre { margin: 0; }
        
        .window-header {
            padding: 10px 16px; background-color: inherit;
            display: ${headerDisplay}; gap: 8px;
            border-bottom: 1px solid rgba(128,128,128, 0.1);
        }
        .dot { width: 12px; height: 12px; border-radius: 50%; }
        .red { background: #ff5f56; } .yellow { background: #ffbd2e; } .green { background: #27c93f; }
        
        .actions { margin-top: 30px; display: flex; gap: 10px; }
        button.btn { padding: 8px 16px; border: none; border-radius: 2px; cursor: pointer; font-size: 13px; }
        .primary { background: var(--btn-bg); color: var(--btn-fg); } .primary:hover { background: var(--btn-hover); }
        .secondary { background: var(--sec-btn-bg); color: var(--sec-btn-fg); } .secondary:hover { background: var(--sec-btn-hover); }
    </style>
</head>
<body>
    <div class="toolbar">
        <button class="icon-btn" onclick="toggleSettings()" title="Settings">
            <svg viewBox="0 0 16 16"><path d="M9.1 4.4L8.6 2H7.4l-.5 2.4-.7.3-2-1.3-.9.8 1.3 2-.2.7-2.4.5v1.2l2.4.5.3.8-1.3 2 .8.8 2-1.3.8.3.4 2.3h1.2l.5-2.4.8-.3 2 1.3.8-.8-1.3-2 .3-.8 2.3-.4V7.4l-2.4-.5-.3-.8 1.3-2-.8-.8-2 1.3-.7-.2zM8 11c-1.7 0-3-1.3-3-3s1.3-3 3-3 3 1.3 3 3-1.3 3-3 3z"/></svg>
        </button>
    </div>

    <div class="settings-menu" id="settingsPanel">
        <div class="menu-item">
            <span>Theme</span>
            <select id="themeSelector">${optionsHtml}</select>
        </div>
        <div class="menu-item">
            <span>Margin (<span id="valDisplay">${settings.padding}</span>px)</span>
            <input type="range" id="marginSlider" min="0" max="100" step="10" value="${settings.padding}">
        </div>
        <div class="menu-item">
            <span>Background Color</span>
            <input type="color" id="bgColor" value="${settings.backgroundColor}">
        </div>
        <hr style="width:100%; border:0; border-top:1px solid var(--menu-border); opacity:0.5;">
        <div class="menu-row"><span>Controls</span><input type="checkbox" id="chkControls" ${settings.showControls ? 'checked' : ''}></div>
        <div class="menu-row"><span>Shadow</span><input type="checkbox" id="chkShadow" ${settings.showShadow ? 'checked' : ''}></div>
        <div class="menu-row"><span>Outline</span><input type="checkbox" id="chkOutline" ${settings.outline ? 'checked' : ''}></div>
    </div>

    <div id="bg-wrapper">
        <div id="window">
            <div class="window-header" id="headerRow">
                <div class="dot red"></div><div class="dot yellow"></div><div class="dot green"></div>
            </div>
            <pre><code class="language-${language}">${safeCode}</code></pre>
        </div>
    </div>

    <div class="actions">
        <button class="btn primary" onclick="save()">Save as PNG</button>
        <button class="btn secondary" onclick="copyImage()">Copy to Clipboard</button>
        <button class="btn secondary" onclick="tweet()">Share to Twitter</button>
    </div>

    <script>
        const vscode = acquireVsCodeApi();
        hljs.highlightAll();
        
        const isDark = ${settings.isDark};
        const stylesUri = "${stylesFolderUri}";

        function syncWindowBg() {
            setTimeout(() => {
                const codeBlock = document.querySelector('code.hljs');
                const win = document.getElementById('window');
                const header = document.getElementById('headerRow');
                if(codeBlock) {
                    const style = window.getComputedStyle(codeBlock);
                    win.style.backgroundColor = style.backgroundColor;
                    header.style.backgroundColor = style.backgroundColor;
                }
            }, 100);
        }
        syncWindowBg();

        const themeSelector = document.getElementById('themeSelector');
        const themeLink = document.getElementById('theme-css');
        const wrapper = document.getElementById('bg-wrapper');
        const win = document.getElementById('window');
        const header = document.getElementById('headerRow');
        const slider = document.getElementById('marginSlider');
        const valDisplay = document.getElementById('valDisplay');
        const colorPicker = document.getElementById('bgColor');
        const panel = document.getElementById('settingsPanel');
        const chkControls = document.getElementById('chkControls');
        const chkShadow = document.getElementById('chkShadow');
        const chkOutline = document.getElementById('chkOutline');

        function toggleSettings() { panel.classList.toggle('open'); }
        function updateSetting(k, v) { vscode.postMessage({ command: 'updateSetting', setting: k, value: v }); }

        themeSelector.onchange = function() {
            let selected = this.value;
            let cssFile = selected;
            if (selected === 'auto') {
                cssFile = isDark ? 'vs2015' : 'vs';
            }
            themeLink.href = stylesUri + '/' + cssFile + '.min.css';
            updateSetting('syntaxTheme', selected);
            syncWindowBg();
        }

        slider.oninput = function() {
            const val = parseInt(this.value);
            wrapper.style.padding = val + 'px';
            valDisplay.innerText = val;
            if (val === 0) wrapper.style.background = 'transparent';
            else wrapper.style.background = colorPicker.value;
            updateSetting('defaultPadding', val);
        }

        colorPicker.oninput = function() {
            if (parseInt(slider.value) !== 0) wrapper.style.background = this.value;
            updateSetting('backgroundColor', this.value);
        }

        chkControls.onchange = function() {
            header.style.display = this.checked ? 'flex' : 'none';
            updateSetting('showWindowControls', this.checked);
        }

        chkShadow.onchange = function() {
            win.style.boxShadow = this.checked ? '0 20px 60px rgba(0,0,0,0.55)' : 'none';
            updateSetting('showShadow', this.checked);
        }

        chkOutline.onchange = function() {
            win.style.border = this.checked ? '1px solid rgba(255,255,255,0.2)' : 'none';
            updateSetting('outline', this.checked);
        }

        function copyImage() {
            html2canvas(document.getElementById('bg-wrapper'), { backgroundColor: null, scale: 2 }).then(canvas => {
                canvas.toBlob(blob => {
                    navigator.clipboard.write([new ClipboardItem({ 'image/png': blob })]).then(() => {
                        vscode.postMessage({ command: 'copySuccess' });
                    });
                });
            });
        }

        function tweet() {
            html2canvas(document.getElementById('bg-wrapper'), { backgroundColor: null, scale: 2 }).then(canvas => {
                canvas.toBlob(blob => {
                    navigator.clipboard.write([new ClipboardItem({ 'image/png': blob })]).then(() => {
                        vscode.postMessage({ command: 'openTwitter' });
                    });
                });
            });
        }

        function save() {
            html2canvas(document.getElementById('bg-wrapper'), { backgroundColor: null, scale: 2 }).then(canvas => {
                vscode.postMessage({ command: 'savePng', data: canvas.toDataURL() });
            });
        }
    </script>
</body>
</html>`;
}

export function deactivate() {}