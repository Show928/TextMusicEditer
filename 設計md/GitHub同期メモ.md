# GitHub同期・更新メモ

## 現在の同期状態

- Repository：Show928/TextMusicEditer
- 正本ブランチ：`main`
- 最新アプリ本体：`main/index.html`
- 現行版：V0.0.119
- 旧アプリ本体：`履歴/V0.0.118/index.html`
- 現行進捗：[進捗_V0.0.119.md](進捗_V0.0.119.md)
- 恒久ルール：[最適化ロードマップ.md](最適化ロードマップ.md)

## 運用ルール

1. 通常作業ではブランチやPull Requestをむやみに増やさず、必要性がなければ `main` へ直接反映する。
2. ルート直下の `index.html` を常に最新版・唯一の正本として扱う。
3. 置き換え前に旧版スナップショットを `履歴/V0.0.xxx/` に保存する。
4. 設計・ロードマップ・現行進捗は `設計md/` に置く。完了済みの版別進捗と旧監査記録は `設計md/履歴/` へ整理する。
5. コード変更後は関連テストとGitHub Actionsを実行し、確定結果・未検証事項・commitをMDに記録する。
6. 単一HTML・オフライン利用、プロジェクト互換性、WAV／MIDI、保存・復旧を維持する。
7. 実旧ファイルのSKIP、Chromiumの端末エミュレーション、Safari／iOS／Android実機結果を明確に区別する。

## 現行版の確認

- V0.0.119のindex.htmlをmainへ直接反映済み。
- 更新前main版は `履歴/V0.0.118/index.html` に退避済み。
- V0.0.117／V0.0.118のChromium CIとGitHub Pages workflowはmain反映commitでsuccess。
- V0.0.119 main CI：[run 48792849068](https://github.com/Show928/TextMusicEditer/actions/runs/48792849068) — 132 PASS／0 FAIL／3 SKIP。
- PR #2はテスト一式をmainへ直接反映したため、マージせずクローズ済み。手動確認の残件は現行進捗MDで管理する。
- 実ユーザー所有の旧プロジェクトファイル、Safari／iOS／Android物理端末、長時間資源試験は別途実施が必要。

以前のV0.0.108同期メモは履歴情報としてGitコミットに残し、このファイルは現行ルールを示す文書として更新しています。


## 今回の整理結果（2026-12-11）

- V0.0.119 CI：[run 48792849068](https://github.com/Show928/TextMusicEditer/actions/runs/48792849068) — 132 PASS／0 FAIL／3 SKIP。
- GitHub Pages deploy：[run 48794390757](https://github.com/Show928/TextMusicEditer/actions/runs/48794390757) — success。
- PR #2はテスト一式をmainへ直接反映したため未マージでクローズ済み。
- 閉じたPRの作業ブランチ `v0.0.119-real-project-device-compat` はinactive状態で残っている。今後はmainへ直接反映する。
- 版別進捗V0.0.106〜V0.0.118とV0.0.106サイズ監査を `設計md/履歴/` に整理し、現行進捗V0.0.119は直下に残した。
- V0.0.119テストページ／runner／LANサーバー／実機チェックリスト／CI workflowをmainに配置した。
