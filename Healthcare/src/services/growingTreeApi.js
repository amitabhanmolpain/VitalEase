import apiClient from './api';

export const growingTreeAPI = {
  getState: async () => {
    const response = await apiClient.get('/growing-tree/state');
    return response.data;
  },
  generateTasks: async (playerStatement, isNewThread = false) => {
    const response = await apiClient.post('/growing-tree/generate-tasks', {
      player_statement: playerStatement,
      is_new_thread: isNewThread
    });
    return response.data;
  },
  generateTasksStream: async (playerStatement, isNewThread, onChunk, onComplete, onError) => {
    try {
      const token = localStorage.getItem("authToken") || localStorage.getItem("token");
      const response = await fetch('/api/growing-tree/generate-tasks', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'Authorization': token ? `Bearer ${token}` : ''
        },
        body: JSON.stringify({
          player_statement: playerStatement,
          is_new_thread: isNewThread
        })
      });

      if (!response.ok) {
        const errData = await response.json().catch(() => ({}));
        throw new Error(errData.msg || `Server error: ${response.status}`);
      }

      const reader = response.body.getReader();
      const decoder = new TextDecoder();
      let buffer = "";

      const processEventBlock = (block) => {
        if (!block.trim()) return;
        const lines = block.split(/\r?\n/);
        let isErrorEvent = false;
        const dataParts = [];

        for (const l of lines) {
          if (l.startsWith("event: error")) {
            isErrorEvent = true;
          } else if (l.startsWith("data: ")) {
            dataParts.push(l.slice(6));
          }
        }

        if (isErrorEvent && dataParts.length > 0) {
          let errMsg = "Stream error";
          try {
            errMsg = JSON.parse(dataParts.join("\n")).msg || errMsg;
          } catch {
            errMsg = dataParts.join(" ");
          }
          throw new Error(errMsg);
        }

        if (dataParts.length > 0) {
          onChunk(dataParts.join("\n"));
        }
      };

      while (true) {
        const { value, done } = await reader.read();
        if (done) break;

        buffer += decoder.decode(value, { stream: true });
        const events = buffer.split("\n\n");
        buffer = events.pop() || "";

        for (const ev of events) {
          processEventBlock(ev);
        }
      }

      if (buffer.trim()) {
        processEventBlock(buffer);
      }

      onComplete();
    } catch (err) {
      onError(err);
    }
  },
  completeTask: async (taskId, taskSize) => {
    const response = await apiClient.post('/growing-tree/complete-task', {
      task_id: taskId,
      task_size: taskSize || 1
    });
    return response.data;
  },
  softenTask: async (taskId, replacementText = '') => {
    const response = await apiClient.post('/growing-tree/soften-task', {
      task_id: taskId,
      replacement_text: replacementText
    });
    return response.data;
  },
  waterTree: async (amount = 5) => {
    const response = await apiClient.post('/growing-tree/water', { amount });
    return response.data;
  },
  clearTasks: async () => {
    const response = await apiClient.post('/growing-tree/clear-tasks');
    return response.data;
  },
  resetTree: async () => {
    const response = await apiClient.post('/growing-tree/reset');
    return response.data;
  },
  transcribeAudio: async (audioBlob) => {
    const formData = new FormData();
    formData.append("audio", audioBlob, "recording.wav");
    const response = await apiClient.post('/growing-tree/transcribe', formData, {
      headers: {
        'Content-Type': 'multipart/form-data'
      }
    });
    return response.data;
  }
};
