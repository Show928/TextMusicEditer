# β版プロジェクト形式変更 — .tmeproj

更新日：2026-12-12

## 決定

β版の動画編集プロジェクトパッケージ拡張子を **`.tmeproj`** に変更する。旧形式との互換性は現段階では維持しない。

- 正式な動画編集プロジェクト拡張子：`.tmeproj`
- MIME：`application/vnd.textmusicedit.project+zip`
- manifest識別子：`TextMusicEditer.ProjectPackage`
- コンテナ：ZIP。manifest.jsonと素材Blobを内包。
- 旧 `.tveproj`、汎用 `.zip`：読み込み対象外。
- Music Studio専用JSON：独立した形式として継続。
- 旧ファイルの自動変換・移行機能は設けない。β版の間は互換性保証を行わない。

## mainへの変更

- `main/index.html` の書き出し名を `.tmeproj` に変更。
- プロジェクトHubのファイル選択を `.tmeproj` に限定（Music Studio JSONは別途保持）。
- インポートAPIで `.tmeproj` 以外を拒否する。
- MIMEとmanifest識別子をTextMusicEditer名へ変更。
- 更新前のV0.0.119版は `履歴/V0.0.119/index.html` に退避。
- FrameEngine／ProjectDataEngine／TimelineEngineの処理内容は変更しない。
- 回帰ブリッジ経由で `.tveproj` と `.zip` の拒否を確認するテストを追加。

## 回帰テスト

- 既存のZIP／manifest／CRC／素材Blobのラウンドトリップfixtureを `.tmeproj` に変更。
- 新形式fixtureからのimport／再読込／素材Blob復元／参照再割当を確認。
- 旧 `.tveproj` を拒否するテストを追加。
- 汎用 `.zip` を拒否するテストを追加。
- V0.0.119の端末診断ページとチェックリストを新拡張子へ更新。
- 過去版の変換や実データ互換性はテスト対象にしない（β版方針）。

## 更新したファイル

- `index.html`
- `tests/v0.0.117-regression.html`
- `tests/v0.0.119-compatibility.html`
- `tests/v0.0.119-compatibility.mjs`
- `tests/v0.0.119-device-checklist.md`
- `tests/v0.0.117-regression.mjs`（新拡張子の出力・旧拡張子拒否を必須テスト化）
- `tests/v0.0.118-regression.mjs`／`tests/v0.0.119-compatibility.mjs`（実行時のファイル指定環境変数を`TME_PROJECT_FILE`へ統一）
- `設計md/基本デザイン調整.md`
- `設計md/最適化ロードマップ.md`

## 履歴

- 変更前index：`履歴/V0.0.119/index.html`
- 履歴退避commit：`081d8836eb7f5991bacb2d0323584b93fd88ec43`
- main index更新commit：`f9eddd866ccc5a5f470173ee9a914dd5a85ccb4d`
- 回帰テスト更新commit：`c9c80b5014bb7ff1339c2c6efdfc2224dd12a88c` ほか、mainへ直接反映。

## CI結果

GitHub Actionsで、mainへ反映した新形式の回帰テストを確認済み。

| workflow | PASS | FAIL | SKIP | 結果 |
|---|---:|---:|---:|---|
| V0.0.117 Multi-Viewport | 75 | 0 | 3 | success |
| V0.0.118 Storage／Music Studio | 93 | 0 | 3 | success |
| V0.0.119 Compatibility | 138 | 0 | 3 | success |
| GitHub Pages build／deploy | — | — | — | [success](https://github.com/Show928/TextMusicEditer/actions/runs/48935170986) |

実行リンク：
- [V0.0.117 CI 48934956660](https://github.com/Show928/TextMusicEditer/actions/runs/48934956660)
- [V0.0.118 CI 48934956644](https://github.com/Show928/TextMusicEditer/actions/runs/48934956644)
- [V0.0.119 CI 48934945642](https://github.com/Show928/TextMusicEditer/actions/runs/48934945642)
- [Pages deploy 48934984142](https://github.com/Show928/TextMusicEditer/actions/runs/48934984142)

各SKIPはユーザー所有の実プロジェクトファイル未提供分。旧形式互換性はβ版方針により検証対象外。

### 新形式で確認した項目

- .tmeprojの書き出し拡張子、MIME、manifest識別子を確認。
- 新形式の合成パッケージをインポートし、保存後の再読込を確認。
- 素材Blob 1件の復元、内容・サイズ一致、asset参照再割当、cleanup ID追跡を確認。
- 旧.tveprojは拒否され、エラーに.tmeprojを選ぶよう表示。
- 汎用.zipも拒否。
- Desktop／Tablet／Mobileの各profileでV0.0.117は25 PASS／0 FAIL／1 SKIP、V0.0.118は31 PASS／0 FAIL／1 SKIP、V0.0.119は46 PASS／0 FAIL／1 SKIP。
- missingRequiredPasses=[]、pageErrors=[]。
- 新形式パッケージ後のcleanupはV0.0.119の各profileで projects=5／projectRemaining=0／assets=3／assetRemaining=0。

GitHub Pagesの最新build／deploy：[run 48935170986](https://github.com/Show928/TextMusicEditer/actions/runs/48935170986) もsuccess。Safari／iOS／Android物理端末の試験は未実施。

## 現在の制約

- 旧 `.tveproj` を読み込めることは保証しない。
- 旧版データの自動変換は実装しない。
- Music Studio用JSONと動画編集用 `.tmeproj` は別形式。
- 今回はファイル形式だけを変更し、UI全体の再設計は行わない。

## main反映後の確定情報

- main index Blob SHA：bb5357b60bfd2e8a634f57e0b0eb74fa563af3ac（1,924,361文字）。
- 変更前V0.0.119 index Blob SHA：879f84b862cedee1b8173491745ad25f85e6a308。
- 履歴/V0.0.119/index.htmlのBlob SHAは変更前indexと完全一致。旧版バックアップの同一性を確認済み。
- 回帰テスト一式とMDはすべてmainへ直接反映。追加ブランチ／PRは作成していない。
- mainは.tmeprojを唯一の動画編集プロジェクトパッケージ拡張子として扱う。Music Studio JSONは別形式。