# Phase 15 — 動画編集由来コード依存調査

## 結論

V0.0.108の現行ソースでは、旧動画編集画面は画面上から隠されていますが、旧編集エンジン群はJavaScript内に残り、互いに参照されています。したがって、**「動画関連の名前が付いたコード」を一括削除するのは不可**です。

最も重要な切り分けは次の3層です。

1. **旧動画編集画面・旧編集エンジン**：現在の画面では非表示。ただしフレーム編集、旧プロジェクト変換、旧プレビュー、旧音声再生の依存が残る。
2. **共有プロジェクト／素材ライブラリ**：現在のプロジェクト管理で利用。動画・画像・音声のメタデータ、サムネイル、Blob、リンク、バックアップなどを保持するため、旧動画編集UIとは別に保護する。
3. **Music StudioのDAW画面**：独立した #musicShellScreen と daw-* UIを持つ。旧 #legacyEditorCompatibility のDOMとは分離されている。

今回の作業は静的依存調査のみです。index.html のコード変更・削除・バージョン更新は行っていません。

## 調査対象と基準

- リポジトリ：Show928/TextMusicEditer
- ブランチ：main
- 対象：index.html
- 基準バージョン：V0.0.108
- Git Blob SHA：a411714eec7f51f39ef28c5d944b6fc0f81049c2
- ソース：2,138,310文字、26,456行
- 調査方法：HTML構造、script/styleブロック、エンジン定義・window公開名・参照箇所・主な呼び出し元を静的検索

## 画面構造の切り分け

| 領域 | ソース上の根拠 | 判定 |
|---|---|---|
| 旧エディター本体 | #app の内側に #legacyEditorCompatibility があり、hidden / aria-hidden="true" / inert が設定されている（約4620行） | DOMは残存。操作対象から隔離 |
| 旧UIのCSS | #legacyEditorCompatibility に display:none!important、visibility:hidden!important、pointer-events:none!important（約2753行） | 旧編集画面は表示されない |
| Music Studio | #musicShellScreen と daw-* のアレンジメント／エディターDOM（約4849行以降） | 旧エディターのラッパー外にある別UI |
| 旧動画プレビュー | #previewCanvas、#effectCanvas と stage7DrawPreviewCanvas（約4744、4836、12922〜13345行） | 旧編集画面のプレビュー経路 |
| 共有素材ライブラリ | プロジェクトハブ／ライブラリ側の素材カード・詳細・プレビュー処理 | 旧編集画面とは別に残す必要あり |

**注意：** 旧DOMが非表示でも、JavaScriptの定義や初期化コードがファイルから消えたわけではありません。イベント登録や起動時処理の実行範囲は、実ブラウザーで追加確認する必要があります。

## エンジン依存マップ

| モジュール | おおよその行 | 主な依存・呼び出し | 現時点の扱い |
|---|---:|---|---|
| FrameEngine | 5523–5741 | ProjectDataEngine、TimelineEngine、PreviewRenderer、PlaybackEngine、AudioEngine、旧タイムライン操作 | **削除不可**。旧編集群の基礎であり、旧AudioEngine／PlaybackEngineも利用 |
| ProjectDataEngine | 6312–6527 | FrameEngineを使うフレーム形式への移行・検証。旧プレビューと編集ブリッジから参照 | 旧プロジェクト形式との互換性を確認するまで保持 |
| TimelineEngine | 6569–6909 | クリップ移動、複製、トラック移動、ドラッグ確定、履歴差分、スナップ、検証 | 旧タイムライン編集で実呼び出しあり。FrameEngine／ProjectDataEngineと一体で扱う |
| MediaEngine | 6927–7143 | PreviewRenderer、VideoDemuxEngine。デコードキュー、容量制限付きキャッシュ、メディア能力判定・管理 | 旧プレビュー系に限定された依存に見える。共有ライブラリDBとは別物 |
| PreviewRenderer | 7170–7840 | stage7DrawPreviewCanvas がフレーム計画・レイヤー合成・画像／動画リソース解決に利用 | 旧編集画面のCanvasプレビューに接続 |
| VideoDemuxEngine | 7847–8422 | stage7EnsureVideoDemuxManager が動画素材のフレーム取得に利用 | 旧動画プレビュー専用候補。削除は画面・呼び出し元の廃止後 |
| PlaybackEngine | 17485–17617 | FrameEngineを使う旧プレビューのフレーム時計・再生同期 | 旧編集用。Music Studioの再生エンジンと同一視しない |
| AudioEngine | 17617–17883 | FrameEngineを使う旧プロジェクト形式のサンプル位置計算、ミックス計画、素材別音声再生 | **Music Studioのシンセ／DAW音声エンジンではない**。旧タイムライン再生系として分離 |

### 参照関係の要点

- FrameEngineは動画表示だけのコードではありません。PlaybackEngineとAudioEngineのサンプル／フレーム変換にも使われています。
- TimelineEngineは、複数クリップ移動・複製・トラック移動、単一クリップのドラッグ確定、フレーム単位の変更履歴などから呼ばれています。
- PreviewRendererとVideoDemuxEngineは、旧画面の previewCanvas / effectCanvas を描画する stage7DrawPreviewCanvas 経路につながっています。
- MediaEngineはPreviewRendererとVideoDemuxEngineの能力判定・素材管理を支えています。名前が似ていても、IndexedDBや共通素材ライブラリそのものではありません。

## 共有素材ライブラリで保護する機能

次は旧動画編集エンジンとは別の共通機能です。動画編集画面を整理するときも、これらを一緒に削除しないこと。

- 素材レコードの image / audio / video 種別、名前、MIME、サイズ、再生時間、画像寸法、fingerprint等の情報
- Blob本体、プロジェクト素材リンク、共通ライブラリのフォルダー・タグ・お気に入り
- サムネイル／波形の生成・キャッシュ、素材詳細、重複候補の表示
- プロジェクト／リポジトリのバックアップと復元、既存データとの互換性
- ライブラリの動画プレビュー（previewHubAsset が通常の HTMLVideoElement を生成する経路、約10406行）
- 編集側の素材確認で使う音声・画像・動画の汎用メディア選択UI（旧編集DOM側にあるものは、UI廃止時にMusic Studioで使う共通APIと分離する）

つまり、**VideoDemuxEngineを外すことと、素材タイプvideoをライブラリから外すことは別作業**です。

## 削除・分離の判断

| 対象 | 判断 | 理由／前提 |
|---|---|---|
| VideoDemuxEngine本体 | 将来の削除候補 | 旧動画プレビューを廃止し、直接呼び出し・診断参照・終了処理をすべて解消した後 |
| Stage 7の動画デコード統合 | 将来の削除候補 | 旧Canvasプレビューと旧動画編集画面の廃止後。旧動画素材のライブラリプレビューは別経路として残す |
| PreviewRenderer本体 | 将来の削除候補 | 旧画面の静止画／図形／テキスト合成も含めて不要と確認してから |
| MediaEngine | 後続候補 | PreviewRenderer／VideoDemuxEngineの参照を解消してから。共通素材管理との混同を避ける |
| PlaybackEngine／旧AudioEngine | 要互換性判断 | 旧プロジェクト再生・音声サンプル境界のテストが必要。Music Studioの音声機能で代替済みと決めつけない |
| FrameEngine／ProjectDataEngine／TimelineEngine | 保留 | 旧データの読み込み・変換・保存・Undo履歴の互換性を先に確認。FrameEngineは旧AudioEngineにも必要 |
| 共通素材ライブラリ・Blob・サムネイル・バックアップ | 保持 | Music Studioとプロジェクトリポジトリの共有基盤 |

## 次の作業順

1. **初期化・呼び出し境界を確定する**：旧エディター用イベント登録、起動時の自己テスト、再生ループ、診断画面、終了時disposeの参照を洗い出す。
2. **共有と旧UIのDOMを分離する**：#legacyEditorCompatibility 内の素材選択UI、共通ライブラリへの接続、プロジェクトハブ側のUIを分類する。
3. **旧画面を段階的に整理する**：旧編集画面のDOM／CSSを先に対象化し、共有ライブラリの動画プレビューは保持する。
4. **旧プレビューエンジンを後から整理する**：VideoDemux → PreviewRenderer → MediaEngineの順で、呼び出し元と資源解放を確認しながら分離する。
5. **フレーム／プロジェクトデータ層は最後に判断する**：旧プロジェクトを取り込む互換ローダーとして残す選択肢も検討する。

## 必須の回帰テスト

- Music Studio：起動、アレンジメント、各エディタータブ、MIDIノート編集、音声読み込み・再生、WAV/MIDI入出力、保存・復旧
- リポジトリ：プロジェクト／素材の一覧、フォルダー・タグ・お気に入り、移動、削除、バックアップ・復元
- 素材：音声・画像・動画それぞれの登録、詳細、サムネイル、重複候補、プレビュー
- 互換性：V0.0.108以前のプロジェクトJSON／パッケージの読み込み、保存、再読込、Undo/Redo
- 資源：Blob URL、メディア要素、デコーダー、キャッシュの解放とプロジェクト切替後の残留確認

## 未確認事項

- 実ブラウザーで旧編集画面の初期化・イベント登録がどこまで実行されるか。
- 起動時に各エンジンの自己テストが自動実行されるか、診断操作時のみか。
- 旧プロジェクトの取り込み経路がMusic Studioの保存形式や素材リンクとどの範囲で共有されるか。
- VideoDemuxEngineはコメント上、ローカルの ./mediabunny.min.mjs を先に読み、失敗時に固定CDNを参照する構成。単一HTML／オフライン方針との関係を後続で確認する。
- Windows／Android実機および長時間利用の実行時検証は未実施。

## 作業記録

- Phase 15の静的依存調査・第1段階を完了。
- アプリ本体のコード変更なし。
- V0.0.108を維持。次は初期化・イベント登録・起動時テストの呼び出し境界を調査する。
