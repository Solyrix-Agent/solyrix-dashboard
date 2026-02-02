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
        const response = await fetch(`${process.env.NEXT_PUBLIC_EXTERNAL_API_BASE}/agents`, {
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
    tone: string[];
    emotions: string[];
    effects: string[];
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
export interface AgentResponse extends AgentData {
    id: string;
    createdAt: string;
    updatedAt: string;
}

export const getAgents = async (token: string): Promise<AgentResponse[]> => {
    try {
        const response = await fetch(`${process.env.NEXT_PUBLIC_EXTERNAL_API_BASE}/agents`, {
            headers: {
                'Authorization': `Bearer ${token}`,
                'Content-Type': 'application/json',
            },
        });

        if (!response.ok) {
            console.error(`Agents Fetch Failed: ${response.status} ${response.statusText}`);
            throw new Error(`Failed to fetch agents: ${response.statusText}`);
        }

        return await response.json();
    } catch (error) {
        console.error('Error fetching agents:', error);
        return [];
    }
};

export const deleteAgent = async (token: string, id: string): Promise<void> => {
    try {
        const response = await fetch(`${process.env.NEXT_PUBLIC_EXTERNAL_API_BASE}/agents/${id}`, {
            method: 'DELETE',
            headers: {
                'Authorization': `Bearer ${token}`,
            },
        });

        if (!response.ok) {
            throw new Error(`Failed to delete agent: ${response.statusText}`);
        }
    } catch (error) {
        console.error('Error deleting agent:', error);
        throw error;
    }
};

export const getAgentById = async (token: string, id: string): Promise<AgentResponse> => {
    try {
        const response = await fetch(`${process.env.NEXT_PUBLIC_EXTERNAL_API_BASE}/agents/${id}`, {
            headers: {
                'Authorization': `Bearer ${token}`,
                'Content-Type': 'application/json',
            },
        });

        if (!response.ok) {
            console.error(`Agent Fetch Failed: ${response.status} ${response.statusText}`);
            throw new Error(`Failed to fetch agent: ${response.statusText}`);
        }

        return await response.json();
    } catch (error) {
        console.error('Error fetching agent:', error);
        throw error;
    }
};

export const updateAgent = async (token: string, id: string, data: Partial<AgentData>) => {
    try {
        const response = await fetch(`${process.env.NEXT_PUBLIC_EXTERNAL_API_BASE}/agents/${id}`, {
            method: 'PATCH',
            headers: {
                'Authorization': `Bearer ${token}`,
                'Content-Type': 'application/json',
            },
            body: JSON.stringify(data),
        });

        if (!response.ok) {
            throw new Error(`Failed to update agent: ${response.statusText}`);
        }

        return await response.json();
    } catch (error) {
        console.error('Error updating agent:', error);
        throw error;
    }
};
