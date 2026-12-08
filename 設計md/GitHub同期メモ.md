# GitHub初回コード同期メモ

## 現状

- 対象リポジトリ：`Show928/TextMusicEditer`
- ブランチ：`main`
- READMEと `設計md/` 内の設計・進捗Markdownは登録済み。
- `index.html` はまだ登録されていない。
- 最新ローカル検証コード：V0.0.106。

## 未完了の理由

現在利用できるGitHub接続アクションはテキスト本文を受け取る形式で、ローカルに生成した約9.6MBの単一HTMLファイル（埋め込みNoto Sans JPフォントを含む）をファイル転送する機能を提供していない。コード内容を欠落させる簡易ローダーや外部フォント参照へ置き換えることは、オフライン要件と単一HTML要件を壊すため行っていない。

## 初回同期手順

ローカル成果物 `TextMusicEditer_V0.0.106_Optimization_Phase12_Large_Project_Render.html` を `index.html` にリネームし、GitHub DesktopまたはGitクライアントでリポジトリ直下へ追加してコミット・pushする。

以後は `index.html` を最新版の正本とし、Markdownの設計・進捗記録は `設計md/` に保存する。
