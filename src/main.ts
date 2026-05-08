import {Editor, MarkdownView, Notice, Plugin, WorkspaceLeaf} from "obsidian";
import {DEFAULT_SETTINGS, WordSpacerSettingTab, WordSpacerSettings} from "./settings";
import {applyWordSpacerToSlice} from "./wordSpacer";

export default class WordSpacerPlugin extends Plugin {
	settings: WordSpacerSettings;
	private actionBoundLeaves = new WeakSet<WorkspaceLeaf>();
	private actionElements: HTMLElement[] = [];

	async onload() {
		await this.loadSettings();

		this.addCommand({
			id: "wrap-mixed-english-inline-code",
			name: "中英混排：反引号包裹并补空格",
			hotkeys: [
				{
					modifiers: ["Mod", "Shift"],
					key: "S",
				},
			],
			editorCallback: (editor: Editor) => this.runWordSpacer(editor),
		});

		if (this.settings.showRibbonIcon) {
			this.registerEvent(
				this.app.workspace.on("active-leaf-change", (leaf) => {
					this.bindActionToLeaf(leaf);
				})
			);

			this.app.workspace.onLayoutReady(() => {
				for (const leaf of this.app.workspace.getLeavesOfType("markdown")) {
					this.bindActionToLeaf(leaf);
				}
			});
		}

		this.addSettingTab(new WordSpacerSettingTab(this.app, this));
	}

	onunload() {
		for (const actionEl of this.actionElements) {
			actionEl.remove();
		}
		this.actionElements = [];
	}

	private bindActionToLeaf(leaf: WorkspaceLeaf | null): void {
		if (!leaf || this.actionBoundLeaves.has(leaf)) {
			return;
		}

		const view = leaf.view;
		if (!(view instanceof MarkdownView)) {
			return;
		}

		const actionEl = view.addAction("case-sensitive", "中英混排格式化", () => {
			this.runWordSpacer(view.editor);
		});
		this.actionBoundLeaves.add(leaf);
		this.actionElements.push(actionEl);
	}

	private runWordSpacer(editor: Editor): void {
		const selection = editor.getSelection();
		if (selection.length > 0) {
			const transformed = applyWordSpacerToSlice(selection);
			if (transformed !== selection) {
				editor.replaceSelection(transformed);
			}
			return;
		}

		const cursor = editor.getCursor();
		const line = editor.getLine(cursor.line);
		const transformedLine = applyWordSpacerToSlice(line);
		if (transformedLine !== line) {
			editor.setLine(cursor.line, transformedLine);
		}
	}

	async loadSettings() {
		this.settings = Object.assign({}, DEFAULT_SETTINGS, await this.loadData() as Partial<WordSpacerSettings>);
	}

	async saveSettings() {
		await this.saveData(this.settings);
	}
}
