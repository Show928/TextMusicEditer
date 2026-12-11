# Phase 15 — 動画編集由来コード依存調査

## 現在の結論

V0.0.110で、旧TextVideoEditer編集画面のDOM・専用CSS・イベント登録コードを削除しました。Music Studioを開く経路に旧カット編集画面を残さない状態になっています。

一方、旧Frame／ProjectData／Timeline／Media／Preview／VideoDemux／Playback／AudioのJavaScript定義と互換APIはまだ残っています。旧プロジェクト形式の読み込み・変換・保存互換性や、外部から公開APIを使うケースを実機確認していないため、これらのエンジン本体はまだ削除していません。

共有プロジェクト管理、共通素材ライブラリ、動画・音声・画像のBlob、サムネイル／波形、タイトル画面の動画プレビューは旧編集UIと別の機能として維持しています。

## 現在の構造

| 領域 | V0.0.110の状態 | 方針 |
|---|---|---|
| 旧カット／テキスト／エフェクト画面 | DOM削除済み | 再導入しない |
| 旧エディターのヘッダーとモバイルメニュー | DOM・専用controller削除済み | 再導入しない |
| 旧編集画面の専用CSS | 対象31 styleブロック削除済み | 共有UIに必要なルールを再導入しない |
| `#app` | 外枠として維持 | Music Studioを格納する共通シェル |
| `#musicShellScreen` | 維持 | Music StudioのDAW画面 |
| `#projectHub` / `#hubLibraryView` | 維持 | プロジェクト管理・共通素材ライブラリ |
| `#hubAssetPreview` | 維持 | video/audio/img要素を使う独立プレビュー |
| 旧動画編集エンジン群 | script内に残存 | 互換性と公開APIの依存確認後に判断 |

旧編集UIを削除しても、動画ファイルを保管庫から削除したわけではありません。素材タイプvideo、元Blob、メタデータ、サムネイル、履歴・バックアップ、タイトル画面プレビューは維持しています。

## 旧エンジン依存マップ

次のエンジンはV0.0.110のJavaScript内にまだ残っています。旧画面DOMがなくなったことだけを理由に、定義ブロックを一括削除しないでください。

| モジュール | 主な依存・役割 | 現時点の扱い |
|---|---|---|
| FrameEngine | ProjectData／Timeline／Playback／旧Audioのフレーム・時刻・サンプル境界計算 | 保留。旧AudioEngine等から参照あり |
| ProjectDataEngine | 旧プロジェクトをフレーム基準データへ移行・検証 | 保留。旧データ互換性を確認する |
| TimelineEngine | 旧クリップ移動、複製、トラック移動、フレーム単位Undo/Redo | 旧操作の呼び出し箇所はDOM削除後に再調査が必要 |
| MediaEngine | CFR/VFR時刻、PTS、デコードキュー、キャッシュ、リソース管理 | PreviewRenderer／VideoDemuxEngineとの依存あり |
| PreviewRenderer | フレームプラン、画像／動画レイヤー合成、Canvas描画 | 旧プレビュー経路の削除候補だが、公開APIとdisposeを確認する |
| VideoDemuxEngine | 動画ソースのPTSに基づくフレーム取得 | 旧動画プレビュー由来の削除候補。ハブプレビューは別経路として保持 |
| PlaybackEngine | 旧プレビューのフレーム時計・再生同期 | Music Studio DAWの再生系とは別。互換性確認まで保留 |
| 旧AudioEngine | フレーム／サンプル位置計算、ミックス計画、素材別音声再生 | Music Studioのシンセ／DAWオーディオと同一視しない。互換性確認まで保留 |

### 参照関係の要点

- FrameEngineは動画表示だけの処理ではなく、旧AudioEngineとPlaybackEngineのフレーム／サンプル変換にも使われます。
- ProjectDataEngineは旧データをフレーム形式へ移行する互換層です。
- TimelineEngineは旧タイムライン操作と変更履歴の計算に使われていました。DOM削除後は外部公開APIや旧プロジェクト互換コードからの参照を改めて確認する必要があります。
- PreviewRendererとVideoDemuxEngineは旧Canvasプレビューの描画・動画フレーム取得経路に接続されていました。DOM削除後も公開APIや終了処理から参照されます。
- MediaEngineは旧プレビュー系のメディア管理です。共有ライブラリのIndexedDBやBlob保管庫そのものではありません。

## 共有機能として必ず維持するもの

- 素材レコードのimage / audio / video種別、名前、MIME、サイズ、再生時間、画像寸法、fingerprint等の情報
- Blob本体、プロジェクト素材リンク、共通ライブラリのフォルダー・タグ・お気に入り
- サムネイル／波形の生成・キャッシュ、素材詳細、重複候補の表示
- プロジェクト／リポジトリのバックアップと復元、旧プロジェクトの保存互換性
- ライブラリの動画プレビュー。ハブ側の `previewHubAsset()` はBlob URLを作成し、通常のHTMLVideoElementを使う独立経路
- Music Studio側の音声読み込み・波形・再生、MIDI編集、WAV/MIDI書き出し

**VideoDemuxEngineを外すことと、素材タイプvideoや動画Blobを保管庫から外すことは別作業です。**

## V0.0.109で実施した分離

- 旧イベント関数 `attachEvents()` の起動時呼び出しを停止。
- 共通range進捗表示listenerを独立させ、DAWのズーム表示を維持。
- 旧テーマ変更イベントから不要な旧Canvas描画呼び出しを除去。
- MusicStudioDAW側のroot-scopedイベント登録、共通ライブラリ、保存、バックアップ、ハブ素材プレビューは変更しない。

## V0.0.110で実施した整理

- `#legacyEditorCompatibility` 以下の旧編集DOMを削除。旧カット／テキスト／エフェクト画面、旧プレビューCanvas、旧タイムライン、旧画面内の素材パネルを対象とした。
- 旧画面専用CSSを31 styleブロック削除。
- 旧モバイルヘッダーメニューcontrollerを削除。
- 未使用となった `attachEvents()` 関数本体を削除。
- 旧画面のヘッダー／保存状態／素材配置に対する古いイベント初期化を除去。
- `#app` と `#musicShellScreen`、プロジェクトハブ、共通素材ライブラリ、独立動画プレビュー、DAW専用イベントを維持。
- 旧エンジン定義、公開Preview／Playback Integration API、フレーム互換層はまだ残す。

### V0.0.110 静的検証結果

| 項目 | 結果 |
|---|---:|
| index.html | 1,959,627 bytes |
| V0.0.109からの削減 | 179,034 bytes（約8.37%） |
| script要素 | 14 |
| style要素 | 84 |
| JavaScript構文解析 | 14 / 14 成功 |
| HTML id属性（script/style外） | 380 |
| 重複ID | 0 |
| div開閉構造 | 整合 |
| 旧編集画面DOM | 0 |
| 旧イベント関数／呼び出し | 0 |
| Music Studio root | 1 |
| 共通ライブラリとハブ動画プレビュー | 維持 |

これはソースの静的確認とJavaScript構文解析です。実ブラウザーでのPC／タブレット／スマートフォンE2E、MIDI/WAV操作、旧プロジェクト互換性、長時間メモリ試験は未実施です。

## 次の作業

1. 旧編集画面の外側に残るグローバルモーダルDOMを、呼び出し箇所・設定画面・プロジェクト互換用途ごとに分類する。
2. `TextVideoEditerPreviewIntegration` と `TextVideoEditerPlaybackIntegration` の公開API、プロジェクト切替時・pagehide時のdispose経路を追い、Music Studioからの実行可能な依存がないか確認する。
3. 旧プロジェクトJSON／パッケージを互換ローダーとしてどこまで扱うか判断する。
4. 実ブラウザー回帰試験を行ってから、VideoDemux → PreviewRenderer → MediaEngine等の分離可否を判断する。
5. Frame／ProjectData／Timeline／Playback／旧Audioは最後に扱い、既存プロジェクトの読み込み・保存・Undo/Redo互換性を優先する。

## 必須の回帰テスト

- Music Studio：起動、アレンジメント、各エディタータブ、MIDIノート編集、音声読み込み・再生、WAV/MIDI入出力、保存・復旧
- リポジトリ：プロジェクト／素材一覧、フォルダー・タグ・お気に入り、移動、削除、バックアップ・復元
- 素材：音声・画像・動画の登録、詳細、サムネイル、重複候補、プレビュー
- 互換性：V0.0.108以前のプロジェクトJSON／パッケージの読み込み、保存、再読込、Undo/Redo
- 資源：Blob URL、メディア要素、デコーダー、キャッシュの解放とプロジェクト切替後の残留確認

## 作業記録

- Phase 15 第1段階：静的なエンジン依存関係を調査。
- V0.0.109：旧エディターのイベント登録をMusic Studioの起動経路から分離。
- V0.0.110：旧編集DOM・専用CSS・旧イベント関数を削除。共有ライブラリとMusic Studioを維持。
- 最新index.html：V0.0.110、1,959,627 bytes。
- 最新Blob SHA：`407e6d2bc22ad16ba53a6bbf3e05029f6911165e`。
- 次は残存するグローバルモーダルDOMと旧公開APIの依存調査を行う。

## V0.0.111 — 旧タイムライン状態保存タイマーの除去

V0.0.110後もmain scriptに、10秒ごとに `captureProjectEditorState()` と `scheduleProjectSave()` を呼ぶ旧チェックポイントタイマーが残っていました。

Music Studioのプロジェクト読み込み経路は `projectEditorActive=true` を設定します。そのため、旧画面DOMが存在しなくてもタイマーはDAW画面で動作し得ます。タイマーは旧 `#timelineScroll` の座標と旧編集状態を読み、共通プロジェクト文書を自動保存する構造でした。これはMusicStudioDAWの独自スナップショット保存とは別処理です。

V0.0.111では、この定期タイマーと `lastEditorStateCheckpoint` を削除しました。MusicStudioDAWの `queueSave()` / `persist()`、既存プロジェクト保存API、ページ終了時の復旧処理は維持しています。

### 静的検証

- index.html：1,959,319 bytes、24,365行
- JavaScript構文解析：14 / 14 scriptブロック成功
- style要素：84
- script/style外のID：380件、重複0件
- div構造：開閉整合
- 旧DOM、`attachEvents`、`lastEditorStateCheckpoint`：すべて0件
- Music Studio DAW、DAW独自保存、ハブ、共有ライブラリ：保持を確認
- 実ブラウザー操作と長時間試験は未実施

## 最新状態

- 最新版：V0.0.111
- index.html Blob SHA：`2cc3dc4f99b605eb76b5cdca2f8f6cb6b5c52129`
- 次は残存する旧グローバルモーダル、JSON編集、素材選択、一括タイムライン操作、公開Preview／Playback APIを個別に分類する。

## V0.0.112 — 旧編集用モーダルDOMの整理

V0.0.110で旧編集画面DOM・イベント登録を取り除いた後も、旧エディター専用モーダルのHTMLがタイトル画面／Music Studio共通領域に残っていました。旧イベント登録関数削除後のソースを再確認し、以下の8モーダルにMusic Studioまたはタイトル画面からの有効な表示経路がないことを確認しました。

- 旧プロジェクト設定：`settingsModal`
- 旧素材ピッカー：`cutAssetPickerModal`
- 旧JSON書き出し形式：`exportSelectModal`
- 旧JSON表示／保存：`jsonModal`
- 旧JSON貼り付け：`pasteModal`
- 旧複数素材タイムライン配置：`batchTimelinePlacementModal`
- 旧タイムライングループ設定：`timelineGroupSettingsModal`
- 旧タイムライントラックレイアウト：`timelineTrackLayoutModal`

V0.0.112では8モーダルの表示DOMと、それらを非表示にするCSSセレクターだけを削除しました。関連する旧関数定義・プロジェクトデータ互換コードは一括削除せず、残存参照を追ってから判断します。

次は次の現行モーダルを誤って消さないよう保護対象として扱います：

- ハブの素材プレビュー／詳細、プロジェクト履歴、共通ラベル、フォルダー移動、ライブラリ整合性チェック
- ソフト設定、新規プロジェクト作成、保存失敗時の復旧
- Music Studio専用プロジェクト設定

### 静的検証

- index.html：1,942,593 bytes
- V0.0.111から16,726 bytes削減
- script：14 / 14 構文解析成功
- style：84
- script/style外のID：302件、重複0件
- div構造：開閉整合
- 対象8モーダルID：すべて0件
- 旧画面DOM、旧イベント関数、旧10秒保存タイマー：0件
- Music Studio、ハブ、共有ライブラリ、独立メディアプレビュー：保持
- 実ブラウザーE2Eは未実施

## 最新状態

- 最新版：V0.0.112
- index.html Blob SHA：`5d8c255db687531375218be7a049b850d17c06f4`
- 次は残存する旧JSON／素材ピッカー／タイムライン関数と公開Preview／Playback APIの依存を分類する。


## V0.0.113 — 未接続JSON／素材ピッカーUIの除去

V0.0.112後の index.html を再検索し、削除済みDOMしか参照しない処理を切り分けました。

### 除去したもの

- 旧JSONモーダル用の makeStagePayload、EXPORT_LEVEL_INFO、openExportSelector、旧 exportJson(level)、normalizeProjectImport、mergeProjectData、importJsonFile、旧コピー処理を削除。
- 旧素材ピッカーの状態変数と、updateCutAssetPickerSelectionUi、renderCutAssetPicker、openCutAssetPicker、attachSelectedCutAssets 等のUI関数群を削除。
- 旧一括タイムライン配置／トラックレーン向けの専用 style id=batchTimelinePlacementStyles を削除。
- 共通用途の downloadBlob() は、プロジェクト／ライブラリ書き出しから参照されるため保持。
- createProjectAssetReference() はハブ側のプロジェクト素材追加処理から使われるため保持。

### 維持したもの・境界

- タイトル画面の previewHubAsset()／closeHubPreview() と #hubAssetPreview。Blob URLと通常のHTMLVideoElement／HTMLAudioElement／画像要素を使う独立経路であり、旧VideoDemuxEngineとは別。
- 現行の importMusicStudioProjectFile() と MusicStudioDAW.applySnapshot() による .musicstudio.json 読み込み。
- .tveproj の importProjectPackage()、プロジェクト管理、共通素材ライブラリ、Blob・メタデータ・サムネイル、Music Studioの保存／復旧。
- 旧一括タイムライン配置のJavaScript関数群は今回の変更では削除していません。DOMがないため利用経路がない候補として、次段階でイベント登録・残存呼び出しを個別確認します。

### 旧エンジンの保留理由

TextVideoEditerPreviewIntegration は旧 #previewCanvas を対象とする renderCurrent() を公開し、画面離脱・プロジェクト切替・pagehideから dispose() が呼ばれます。TextVideoEditerPlaybackIntegration も getSnapshot／seekFrame／play／pause を公開しています。これらの外部利用者や旧プロジェクトの互換性は未検証です。

したがって FrameEngine、ProjectDataEngine、TimelineEngine、MediaEngine、PreviewRenderer、VideoDemuxEngine、PlaybackEngine、旧AudioEngineの定義と公開APIは保持します。Music Studio DAWの再生・音声処理とは別系統として扱い、外部APIの廃止判断と実機回帰を終えてから分離します。

### V0.0.113 静的検証

| 項目 | 結果 |
|---|---:|
| index.html（取得内容の文字数） | 1,922,658 |
| V0.0.112からの削減 | 19,935文字（約1.03%） |
| JavaScript script要素 | 14 |
| JavaScript構文解析 | 14 / 14 成功 |
| script/style外のID | 302 |
| 重複ID | 0 |
| div開閉 | 376 / 376、整合 |
| 旧JSONモーダル用関数群 | 除去 |
| 旧素材ピッカー関数群 | 除去 |
| 旧一括配置専用CSS | 除去 |
| ハブ動画プレビュー／Music Studio JSON読み込み | 維持 |

構文解析は各script本文をV8のFunctionパーサーへ渡す静的検査です。実ブラウザー上の起動・操作試験ではありません。PC／モバイルE2E、MIDI/WAV、旧プロジェクト読込、Blob／デコーダーの長時間解放試験は未実施です。

## 最新状態

- 最新版：V0.0.113
- index.html Blob SHA：32def4e0e94469e347889280f9dada9b40ae5070
- 次は旧一括配置・ドラッグ＆ドロップなどのタイムライン関数の参照を整理し、Preview／Playback公開APIの互換契約とdispose経路を確認する。


## V0.0.114 — 旧タイムライン未接続処理とメディア資源寿命の整理

V0.0.113で未接続候補として残した旧一括配置・ライブラリからのタイムラインD&Dを、HTML DOM・イベント登録・関数参照で再確認しました。旧 `#timelineScroll`、`#timelineInner`、`#timelineTracks`、`#mediaLibraryList`、`#cutSharedLibraryList`、`#previewCanvas`、`#effectCanvas`、`#batchTimelinePlacementModal` はDOMに存在せず、バッチ選択・D&Dのイベント登録もありませんでした。

### 除去した処理

- バッチ配置の選択状態、一覧へのチェックボックス注入、ツールバー更新、順序変更、モーダル描画、再生時間解決、一括配置処理。
- ライブラリ素材から旧タイムラインへのD&D用MIME、ドラッグ状態、ドロップ位置計算、ドロップインジケーター、イベントハンドラー。
- 未参照の `insertSourceRange()`、`rippleDeleteSelected()`、`removeTimelineGaps()`。
- 汎用トラックID生成は旧バッチ名の `batchTimelineTrackSpec()` から `timelineLaneTrackSpec()` に改名して維持。`defaultTimelineLaneSpec()` と `timelineLaneSpecForElement()` から参照され、旧プロジェクトのトラックID規約に関わるため削除しない。

### 旧エンジン・API依存の結論

- FrameEngine／ProjectDataEngine／TimelineEngineは、フレーム文書の移行・検証・秒／フレーム変換・確定編集の処理から参照される。今回削除したUIラッパーだけを理由にエンジン本体は削除しない。
- MediaEngine／PreviewRenderer／VideoDemuxEngineは `TextVideoEditerPreviewIntegration` の描画・メディア管理経路を構成する。VideoDemuxはハブの `previewHubAsset()` ではなく、旧Canvasプレビュー用。
- PlaybackEngine／旧AudioEngineは `TextVideoEditerPlaybackIntegration` と旧フレーム時計・音声コントローラーに接続する。Music Studioの `MusicStudioDAW` の再生・AudioContext系とは別系統。
- リポジトリ内にPreview／Playbackの外部利用者は見つからなかったが、window公開APIであり、GitHubリポジトリ外の利用者は調査できないためAPI削除は行わない。

### 公開API互換契約

- `TextVideoEditerPreviewIntegration` は `apiVersion: 1` と `compatibility: 'legacy-editor-preview'` を追加。既存の `getStatus()`、`renderCurrent()`、`dispose()` は維持。
- `TextVideoEditerPlaybackIntegration` は `apiVersion: 1` と `compatibility: 'legacy-editor-playback'` を追加。既存の `getSnapshot()`、`seekFrame()`、`play()`、`pause()` は維持し、互換API利用者が明示的に資源解放できる `dispose()` を追加。
- Preview破棄は進行中renderをstale扱いでresolveし、Renderer、MediaManager、VideoDemuxManagerを破棄して管理参照とフレーム文書キャッシュをリセットする。
- Playback破棄は再生停止、AudioPlaybackControllerの `dispose()`、コントローラー参照のnull化、Playback clock／monitorのリセットを行う。null化するため次回の再生時に新しいAudioPlaybackControllerを生成できる。
- 統合破棄関数 `stage7DisposeProjectMediaResources()` を、pagehide、Music Studio画面からの離脱、プロジェクト切替の3経路で使用する。Preview API単独の `dispose()` とPlayback API単独の `dispose()` も利用可能。
- ハブの動画プレビューは独立HTMLVideoElement経路のまま維持。共有Blob・素材ライブラリ・サムネイルは変更しない。

### V0.0.114 静的検証

| 項目 | 結果 |
|---|---:|
| index.html（取得内容の文字数） | 1,902,081 |
| V0.0.113からの削減 | 20,577文字（約1.07%） |
| JavaScript script要素 | 14 |
| JavaScript構文解析 | 14 / 14 成功 |
| script/style外のID | 302 |
| 重複ID | 0 |
| div開閉 | 376 / 376、整合 |
| 旧バッチ配置／D&D／IN/OUT／リップルラッパー | 削除確認 |
| 汎用トラックID生成 | 維持（timelineLaneTrackSpec） |
| Preview／Playback API | apiVersion 1として維持 |
| pagehide／view-exit／project-switch | 共通dispose経路を確認 |
| 共有ライブラリ・ハブ動画プレビュー・Music Studio | 維持 |

構文解析とDOMカウントは静的検査であり、ブラウザーでの実動作試験ではありません。PC／モバイルE2E、MIDI/WAV、旧プロジェクト再読込、実デコーダー／AudioContextの長時間解放試験は未実施です。

## 最新状態

- 最新版：V0.0.114
- index.html Blob SHA：`7c8627390742cc0b2cfe93707d448befbd480f55`
- 次は、旧ProjectDataのロード／保存／Undo/Redo互換を維持したまま、エンジン間の参照境界をさらに検証する。外部API利用を確認できない限り、公開Preview／Playback APIは削除しない。


## V0.0.115 — 旧プロジェクトデータ／タイムライン履歴の互換確認

V0.0.114のメディア資源寿命整理に続き、FrameEngine／ProjectDataEngine／TimelineEngineの実行時参照と履歴適用経路を再調査しました。3エンジンはいずれも未接続コードではなく、現行ソースから呼び出されています。

### 依存調査の結論

- **FrameEngine**：ProjectDataの旧秒単位データ移行、フレーム境界確定、Preview用フレーム文書、旧AudioEngineのフレーム／サンプル変換から参照されています。互換層として維持します。
- **ProjectDataEngine**：stage7CreateFrameDocument()の旧形式→V2シャドウ変換、プロジェクト保存後のV2シャドウ保存、プロジェクト削除時の保留保存キャンセルから参照されています。V2データは旧形式のライブ編集文書を置き換えず、別ストアで保持します。
- **TimelineEngine**：クリップ移動・トリミング・分割、複数クリップ移動、トラック移動、Undo/Redoのchange set適用から参照されています。公開グローバルAPIもあるため、定義ブロックは維持します。
- rippleDeleteRange()は現行UIの呼び出し箇所を確認できませんでしたが、TimelineEngineの公開APIとselfTestから参照されるため今回削除していません。
- MusicStudioDAWのMIDIノート履歴・プロジェクト保存・WAV/MIDI入出力は独立したDAW側処理です。今回の旧フレーム互換エンジン変更対象には含めていません。

### V0.0.115で実装した修正

1. **トリミング時の構造共有を維持**
   - trimElement()が変更対象以外の全要素をJSON cloneしていた処理を改め、未変更要素は元の参照を維持します。
   - assets配列や未変更要素の大きなmetadata／thumbnailを複製せず、change setにも実際に変更したクリップだけを記録します。
2. **Undo／Redoの失敗時に履歴を保持**
   - change set適用が成功する前に履歴スタックから項目をpopしない順序に変更しました。
   - 不正な文書や適用エラーが発生しても、Undo／Redoの対象履歴を失わないようにしています。
3. **V2シャドウ保存エラーを捕捉**
   - ProjectDataEngine.flush()の保存処理を例外捕捉し、例外をpersist-failedとしてlastFailuresへ記録します。
   - IndexedDB初期化等で保存Promiseがrejectした場合に、タイマー経由の未処理rejectionにならないようにします。保存失敗そのものを成功扱いにはしません。

### V0.0.115 静的・エンジン検証

| 項目 | 結果 |
|---|---:|
| index.html取得内容 | 1,902,962文字 |
| V0.0.114からの差分 | +881文字（回帰テスト追加を含む） |
| FrameEngine selfTest | 13 / 13 成功 |
| ProjectDataEngine selfTest | 18 / 18 成功 |
| TimelineEngine selfTest | 29 / 29 成功 |
| 3エンジン合計 | 60 / 60 成功 |
| JavaScript script要素／構文解析 | 14 / 14 成功 |
| style要素 | 83 |
| script/style外のHTML ID | 302 |
| 重複ID | 0 |
| div開閉数 | 376 / 376、一致 |

エンジンselfTestは、GitHub上の実ソースから各エンジン定義を分離し、V8環境で個別実行した結果です。全script構文解析・HTML ID／div数も静的検査です。IndexedDBを使った実プロジェクトの移行・バックアップ・復元や、ブラウザー上の実操作を実施した結果ではありません。

### 未実施の回帰試験

- V0.0.108以前を含む実プロジェクトJSON／.tveprojの読み込み、保存、再読込
- IndexedDBのV2シャドウ保存／旧バックアップ復元、保存失敗・キャンセル・削除競合
- 旧タイムラインのドラッグ、分割、トリム、複数選択、Undo/Redoのブラウザー実操作
- Music Studioの起動、MIDI編集履歴、音声読込・再生、WAV/MIDI入出力、.musicstudio.json保存・復旧
- PC／タブレット／モバイルE2E、長時間のメモリ・メディア資源試験

### 最新状態

- 最新版：V0.0.115
- index.html Blob SHA：d7b910c410f56b1aa511fc7f45345541a004938
- 次段階では実ブラウザーで旧プロジェクトの読み書きとUndo/Redoを回帰し、結果が確認できるまでFrame／ProjectData／Timelineの公開APIと互換エンジンを維持します。


## V0.0.116 — 旧プロジェクトのブラウザー回帰検証

V0.0.115で単体テストに留まっていた保存・読込・履歴変換を、GitHub Actions上のHeadless Chromiumで実行しました。

### 実装

- `tests/v0.0.116-regression.html`：同一オリジンでアプリを起動するブラウザー回帰ページ。
- `tests/v0.0.116-regression.mjs`：Playwrightでサーバー起動、テスト操作、結果集計を行うNode.jsランナー。
- `.github/workflows/v0.0.116-browser-regression.yml`：`index.html`／`tests/**`変更時にChromium試験を実行。
- `index.html`：`?regression=v0.0.116` の場合だけ利用可能なテストブリッジを追加。通常起動では公開しない。
- 旧エディターDOMが未マウントの場合、`renderAll()` が削除済みの `#seekRange` 等にアクセスしないようガードを追加。履歴と保存の状態更新は続行する。

FrameEngine／ProjectDataEngine／TimelineEngineの計算・保存形式・公開API、Preview／Playback公開API、Music Studioおよび共有素材ライブラリの中核処理は変更していません。

### Chromium CI結果

実行：[GitHub Actions — Chromium regression](https://github.com/Show928/TextMusicEditer/actions/runs/48046967069)

| 項目 | 結果 |
|---|---:|
| FrameEngine selfTest | 13 / 13 |
| ProjectDataEngine selfTest | 18 / 18 |
| TimelineEngine selfTest | 29 / 29 |
| IndexedDB起動／version | PASS／v7 |
| 保存ストア確認 | PASS |
| 旧形式fixture保存・再読込 | PASS |
| 旧形式→V2フレーム移行 | PASS |
| V2シャドウ＋旧形式バックアップ | PASS／両方生成・status=current |
| `.tveproj` fixture ZIP／インポート／保存 | PASS |
| スナップショットUndo／Redo | PASS |
| Timeline change set Undo／Redo | PASS |
| Undo／Redo後の保存・再読込・再オープン | PASS |
| 一時データ削除 | 2件削除／残存0件 |
| ブラウザーpage error | 0件 |

**合計：17 PASS／0 FAIL／1 SKIP**

Timeline change setの位置は開始45フレーム、Undo後45、編集後57、Redo後57を確認しました。V2保存はシャドウと旧形式バックアップの両方が存在し、状態は`current`でした。

### SKIPと未検証事項

- ユーザー所有の実旧 `.tveproj` は提供されていないため、実データファイル検査はSKIP。今回のZIP fixtureはmanifestと空の素材配列を使用しており、実プロジェクトの素材Blobや古い版ごとの実データ構造までは検証していません。
- 旧エディターDOMは削除済みのため、旧タイムラインUIの視覚操作試験ではありません。プロジェクトデータの読み書きと履歴適用APIをブラウザー上で確認しています。
- Safari／iOS／Android、PC／タブレットの表示・操作、Music Studio、MIDI/WAV、長時間メモリ・デコーダー解放は未実施。

### V0.0.116 静的検証

| 項目 | 結果 |
|---|---:|
| index.html文字数 | 1,912,805 |
| index.html Blob SHA | `ba5d2484be6af73d3b3fabd83a1bca71e2eb0d6a` |
| JavaScript script要素／構文解析 | 14 / 14 |
| script/style外のHTML ID | 302 |
| 重複ID | 0 |
| script/style外div開閉 | 376 / 376 |
| 回帰テストHTMLのスクリプト構文 | 2 / 2 |

### 最新状態

- 最新版：V0.0.116
- Chromium fixture回帰：17 PASS／0 FAIL／1 SKIP
- 実ユーザーの旧プロジェクトファイル検査：未実施
- FrameEngine／ProjectDataEngine／TimelineEngineおよびPreview／Playback公開API：維持
- 次段階では実旧ファイルと素材Blobを含む読込・保存・復元を確認し、PC／モバイルおよびMusic Studioの回帰を進める。


## V0.0.117 — 実素材Blob・旧形式・マルチビューポート回帰

V0.0.116の空素材fixtureを拡張し、素材Blobを含むプロジェクトパッケージ往復、旧JSONスキーマ移行、旧バックアップ復元、Desktop／Tablet／Mobile相当のChromium条件を追加しました。

### 実装と検証内容

- PNG素材BlobをIndexedDBへ保存し、プロジェクトassetsと要素assetIdに接続。
- 現行のTextVideoEditer.ProjectPackage／packageVersion 1形式でmanifestと素材entryをZIP化し、readStoreZip()とimportProjectPackage()で往復。
- インポート後の新asset ID割当、Blobのbyte単位一致、サイズ、素材ライブラリtags／favorite、プロジェクト要素参照の再マッピングを検証。
- ZIP内素材データの1 byteを破損させ、CRC不一致時に読み込みが拒否されることを検証。
- schemaVersion欠落／assets欠落／FPS欠落のレガシー文書、schemaVersion 0.9.0・29.97fps文書をProjectDataEngine.migrate()でV2へ変換。
- V2シャドウ・旧形式バックアップを作成し、変更した文書を旧バックアップから復元。
- スナップショットUndo/RedoとTimeline change set Undo/Redo、IndexedDB保存・再読込・再オープンを再検証。
- Desktop 1440×1000／DPR 1、Tablet 768×1024／DPR 2／touch、Mobile 390×844／DPR 3／isMobileの3 Chromium contextで同じ回帰を実行。

### 検査で発見した不具合

画像素材のインポートがバックグラウンドプレビュー生成をキューに入れた際、存在しないwaitForMediaPreviewTurn()を呼び出してキューが停止する問題を確認しました。既存の協調スケジューリング関数yieldToMain()へ置き換え、素材プレビュー生成をメインスレッドへ制御を返しながら進めるよう修正。テスト終了時は対象asset IDのプレビュー／fingerprint処理が実行中の場合、最大8秒まで完了を待ち、一時Blobとライブラリレコードを削除します。

### GitHub Actions結果

実行：[V0.0.117 Multi-Viewport Browser Regression](https://github.com/Show928/TextMusicEditer/actions/runs/48049443477)

| プロファイル | PASS | FAIL | SKIP |
|---|---:|---:|---:|
| Desktop Chromium | 21 | 0 | 1 |
| Tablet Chromium | 21 | 0 | 1 |
| Mobile Chromium | 21 | 0 | 1 |
| **合計** | **63** | **0** | **3** |

各プロファイルのSKIPは、ユーザー所有の旧.tveproj／JSONファイルが提供されていないことによる実ファイル検査のみ。合成PNG fixtureの保存・CRC・再割当・Blob一致・タグ／favorite・参照再マッピングは通過。各プロファイルでpage errorは0件、一時プロジェクト2件とasset Blob／library row 2件は削除され、残存0件です。

### 未実施・制約

- ユーザー所有の実旧.tveproj／JSONと、その素材Blobを用いたファイル固有の互換試験。
- Safari／iOS／Androidの実機。今回のTablet／MobileはChromiumのviewport・touch emulation。
- 音声／動画の実デコーダー、長時間メモリ、Music Studio、MIDI/WAV入出力。
- ZIP64／圧縮ZIPや未知のpackageVersionの新規サポート。

### V0.0.117 静的検証

| 項目 | 結果 |
|---|---:|
| index.html文字数 | 1,923,120 |
| index.html Blob SHA | `7b44aed86b4a82388082fce223090a6229ca385b` |
| JavaScript script要素／構文解析 | 14 / 14 |
| script/style外のHTML ID | 302 |
| 重複ID | 0 |
| script/style外div開閉 | 376 / 376 |
| 回帰HTMLスクリプト構文 | 2 / 2 |
| Playwright runner構文 | 成功 |

### 最新状態

- 最新版：V0.0.117
- Desktop／Tablet／Mobile Chromium：63 PASS／0 FAIL／3 SKIP
- FrameEngine／ProjectDataEngine／TimelineEngineおよびPreview／Playback公開API：維持
- 次段階：実旧ファイルの互換、Safari／実機、Music Studio保存復旧、MIDI/WAV、長時間メモリ・デコーダー試験。


## V0.0.119時点の現行結論（2026-12-11）

### 整理済みの範囲

- V0.0.109〜V0.0.114で旧エディターイベント層、旧編集DOM／専用CSS、未接続JSON・素材ピッカーUI、未接続タイムライン処理を段階的に整理した。
- V0.0.115〜V0.0.119でProjectData／Timelineの履歴互換、IndexedDB復旧、素材Blobを含むパッケージの合成fixture回帰、旧JSON移行、ブラウザー端末機能診断を補強した。
- V0.0.119のmain CI：[run 48792849068](https://github.com/Show928/TextMusicEditer/actions/runs/48792849068) — 132 PASS／0 FAIL／3 SKIP。3 SKIPはユーザー所有の実旧プロジェクトが未提供であることによる。
- V0.0.117／V0.0.118の回帰もmainでsuccess。PlaywrightのTablet／MobileはChromium emulationであり、物理端末の検証とは区別する。

### 維持する境界

- FrameEngine、ProjectDataEngine、TimelineEngine、およびPreview／Playback Integration APIは現時点で削除しない。
- 旧プロジェクト互換ローダー、共有素材ライブラリ、Music Studio、プロジェクト管理、動画プレビューとの公開境界を、実旧ファイル・外部呼び出し・実機操作で確認するまでは維持する。
- 既存UIの整理が完了したことと、互換エンジン／公開APIが不要になったことは同義ではない。

### 残っている検証

1. ユーザー所有の実旧 `.tveproj`／JSONと、必要な外部素材Blobを用いたファイル固有の移行・復元検証。
2. iOS Safari／Android Chrome／PCブラウザーの実機・実ブラウザー操作。
3. 実メディア、長時間保存、バックグラウンド復帰、OSストレージ整理、AudioContext／Blob URL解放。
4. 大規模タイムラインの描画・スクロール・ズーム・ドラッグ性能実測。

詳細な優先順位とチェックリストは [V0.0.119進捗](進捗_V0.0.119.md) と [最適化ロードマップ](最適化ロードマップ.md) を正とする。この文書のV0.0.117以前の「最新状態」記録は各時点の履歴であり、現行状態を示すものではない。
