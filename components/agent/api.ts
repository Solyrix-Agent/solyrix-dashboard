export interface AgentData {
    name?: string;
    metadata: {
        global: {
            instructions: string;
            system_instruction: string;
        };
        greet: {
            status: boolean;
            type: string;
            text: string;
            allow_interruptions?: boolean;
        };
        voice: {
            id: string;
        };
        language: {
            id: string;
        };
        ambience: {
            id: string;
        };
        tools?: string[];
        knowledgebase?: {
            id: string;
            topk: number;
        };
        idleuser?: {
            nudge: number;
            nudge_interval: number;
            nudge_text: string;
        };
    };
}

export const createAgent = async (token: string, agentData: AgentData) => {
    try {
        const response = await fetch(`${process.env.NEXT_PUBLIC_API_URL}/agents`, {
            method: 'POST',
            headers: {
                'Authorization': `Bearer ${token}`,
                'Content-Type': 'application/json',
            },
            body: JSON.stringify(agentData),
        });

        if (!response.ok) {
            throw new Error(`Failed to create agent: ${response.statusText}`);
        }

        return await response.json();
    } catch (error) {
        console.error('Error creating agent:', error);
        throw error;
    }
};

export interface KnowledgeBase {
    id: string;
    name?: string;
    filename?: string;
}

export const getKnowledgeBases = async (token: string): Promise<KnowledgeBase[]> => {
    try {
        const apiBase = process.env.NEXT_PUBLIC_EXTERNAL_API_BASE;
        console.log(`Fetching KBs from: ${apiBase}/documents`);

        const response = await fetch(`${apiBase}/documents`, {
            headers: {
                'Authorization': `Bearer ${token}`,
            },
        });

        if (!response.ok) {
            console.error(`KB Fetch Failed: ${response.status} ${response.statusText}`);
            throw new Error(`Failed to fetch knowledge bases: ${response.statusText}`);
        }

        const data = await response.json();
        return Array.isArray(data) ? data : data.documents || [];
    } catch (error) {
        console.error('Error fetching knowledge bases:', error);
        return [];
    }
};

export interface AgentConfig {
    tools: string[];
    voice: string[];
    ambience: {
        id: string[];
    };
    language: string[];
}

export const getAgentConfig = async (): Promise<AgentConfig | null> => {
    try {
        const apiBase = process.env.NEXT_PUBLIC_EXTERNAL_API_BASE;
        console.log(`Fetching Agent Config from: ${apiBase}/agent/config`);

        const response = await fetch(`${apiBase}/agent/config`);

        if (!response.ok) {
            console.error(`Agent Config Fetch Failed: ${response.status} ${response.statusText}`);
            return null;
        }

        const data = await response.json();
        console.log("Agent Config Data:", data);
        return data;
    } catch (error) {
        console.error('Error fetching agent config:', error);
        return null;
    }
};
