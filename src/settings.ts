import {App, PluginSettingTab, Setting} from "obsidian";
import WordSpacerPlugin from "./main";

export interface WordSpacerSettings {
	showRibbonIcon: boolean;
}

export const DEFAULT_SETTINGS: WordSpacerSettings = {
	showRibbonIcon: true,
};

export class WordSpacerSettingTab extends PluginSettingTab {
	plugin: WordSpacerPlugin;

	constructor(app: App, plugin: WordSpacerPlugin) {
		super(app, plugin);
		this.plugin = plugin;
	}

	display(): void {
		const {containerEl} = this;

		containerEl.empty();

		new Setting(containerEl)
			.setName("显示顶部按钮")
			.setDesc("在编辑区顶部动作栏显示“中英混排格式化”按钮")
			.addToggle((toggle) =>
				toggle
					.setValue(this.plugin.settings.showRibbonIcon)
					.onChange(async (value) => {
						this.plugin.settings.showRibbonIcon = value;
						await this.plugin.saveSettings();
					})
			);
	}
}
