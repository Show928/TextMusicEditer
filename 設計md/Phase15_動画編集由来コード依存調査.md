# Phase 15 — 動画編集由来コード依存調査

## 結論

V0.0.108の現行ソースでは、旧動画編集画面は画面上から隠されていますが、旧編集エンジン群はJavaScript内に残り、互いに参照されています。したがって、**「動画関連の名前が付いたコード」を一括削除するのは不可**です。

最も重要な切り分けは次の3層です。

1. **旧動画編集画面・旧編集エンジン**：現在の画面では非表示。ただしフレーム編集、旧プロジェクト変換、旧プレビュー、旧音声再生の依存が残る。
2. **共有プロジェクト／素材ライブラリ**：現在のプロジェクト管理で利用。動画・画像・音声のメタデータ、サムネイル、Blob、リンク、バックアップなどを保持するため、旧動画編集UIとは別に保護する。
3. **Music StudioのDAW画面**：独立した #musicShellScreen と daw-* UIを持つ。旧 #legacyEditorCompatibility のDOMとは分離されている。

第1段階では静的依存関係を調査し、第2段階ではMusic Studioの起動経路から旧エディターのイベント登録を分離しました。動画編集エンジン本体・共有素材管理・旧プロジェクト互換処理の削除は行っていません。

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

1. **初期化・呼び出し境界を確定する**：旧イベント登録はMusic Studioの起動経路から分離済み。次は残存する旧プレビュー／Playback Integrationの公開API・dispose経路を実行時確認する。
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
- Frame／Timeline／Media／Preview／VideoDemux等の自己テスト関数は定義・公開されていますが、ソース内に `.selfTest()` / `.selfTestAsync()` の呼び出しは見つかりませんでした。自動実行は確認できず、実行時診断側からの呼び出し有無は未確認です。
- 旧プロジェクトの取り込み経路がMusic Studioの保存形式や素材リンクとどの範囲で共有されるか。
- VideoDemuxEngineはコメント上、ローカルの ./mediabunny.min.mjs を先に読み、失敗時に固定CDNを参照する構成。単一HTML／オフライン方針との関係を後続で確認する。
- Windows／Android実機および長時間利用の実行時検証は未実施。

## 起動・イベント境界調査（第2段階）

### 起動経路

- main script内で旧エディター用 `attachEvents()` が一度呼ばれていました（V0.0.108）。
- 旧 `loadProjectIntoEditor` は `initializeEditorWorkspaceView()` を呼び、旧カット／タイムライン描画を初期化する構造でした。
- ただし、その後のスクリプト末尾で `loadProjectIntoEditor` がMusic Studio用の関数に上書きされます。実際のプロジェクト起動は `#musicShellScreen` を表示する経路で、旧画面の初期化関数は通常の起動経路から呼ばれません。
- Music StudioのDAWイベントは別スクリプトで `#musicShellScreen` をrootに登録しています。タイムライン、ピアノロール、DAWキーボード操作はこの独立したイベント層で処理されています。

### 旧イベント登録の問題

V0.0.108の `attachEvents()` は、非表示の旧DOMに対してイベントを登録するだけでなく、次の全体イベントも登録していました。

- `window.resize`：旧タイムラインを再描画し、旧プレビューの `drawBoth()` を呼ぶ。
- `window.keydown`：Ctrl+Z / Ctrl+Yを旧エディターのUndo/Redoへ送る。アプリ全体で発火し、DAW側のキーボード操作と競合する余地がある。
- `window.pointermove/pointerup/pointercancel`：旧タイムラインのドラッグ確定処理を監視する。
- `document.keydown`：旧モーダル／タイムラインメニューのEscape処理を監視する。

旧DOMが非表示・inertでも、これらのwindow/document listenerは有効なままです。特にresizeから旧プレビューを呼び出せるため、「DAWのみの画面では旧動画デコード／プレビューを起動しない」という分離方針に反する不要な入口でした。

### V0.0.109で実施した変更

- `attachEvents()` の起動時呼び出しを停止。関数本体・旧UI・旧エンジンは削除せず、旧互換コードとして残しました。
- DAWのタイムラインズーム用range入力にも必要な共通の進捗表示更新だけを、独立したdocument input listenerとして維持しました。
- タイトル画面のテーマ切替とstorageイベントから、旧Canvasを描画する `drawBoth()` 呼び出しを外しました。
- MusicStudioDAW側のroot-scopedイベント登録、共通ライブラリ、プロジェクト保存、バックアップ、素材プレビュー経路は変更していません。

### 自己テスト・遅延初期化

- エンジン内の `selfTest` / `selfTestAsync` は定義されていますが、ソース内にそれらを呼び出す箇所は確認できませんでした。現状、起動時に重い自己テストを自動実行する構造ではありません。
- VideoDemuxのmanager生成は旧 `stage7DrawPreviewCanvas` の動画レイヤー処理から遅延して行われ、ライブラリ読み込みもframe取得側の遅延処理です。
- ただし `TextVideoEditerPlaybackIntegration` と `TextVideoEditerPreviewIntegration` の公開API、および旧描画関数定義は残っています。外部から明示的に呼び出す可能性を排除できないため、エンジン本体の削除は保留します。

### 静的検証

- GitHub mainの `index.html`：2,138,661 bytes、26,458行。
- `attachEvents();` の呼び出し：0件。関数定義は1件残存。
- 共通range進捗表示listener：残存。
- MusicStudioDAWのタイムライン／ピアノロール／キーボードlistener：残存。
- 旧Canvasを描画するテーマ変更経路：タイトル画面およびstorageイベントから削除。
- HTML内script要素：15件、style要素：115件。
- 実ブラウザーのPC／モバイルE2E、Node構文検査、旧プロジェクトを使った外部公開APIの実行試験は未実施。今回の検証はソース静的確認です。

## 作業記録

- Phase 15の静的依存調査と起動イベント分離を完了（V0.0.109）。
- 旧動画編集エンジン本体、共有素材ライブラリ、プロジェクトデータ形式は維持。
- 次は旧DOM/CSSの共有UI境界を分類し、旧公開APIの実行時依存を確認する。
