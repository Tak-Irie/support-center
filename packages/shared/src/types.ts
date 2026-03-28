/** ユーザーからの質問リクエスト */
export interface AskRequest {
	question: string;
}

/** ドキュメントソース情報 */
export interface Source {
	title: string;
	url: string;
	snippet: string;
}

/** 最終的な回答レスポンス */
export interface AskResponse {
	answer: string;
	sources: Source[];
}

/** エージェントのタスク種別 */
export type AgentTaskType = "doc-search" | "code-example" | "pricing";

/** Orchestrator が生成するタスク */
export interface AgentTask {
	type: AgentTaskType;
	query: string;
}

/** 各検索エージェントの実行結果 */
export interface AgentResult {
	type: AgentTaskType;
	content: string;
	sources: Source[];
}
