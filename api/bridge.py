import json
import os
import sys
from pathlib import Path

sys.path.insert(0, str(Path(__file__).resolve().parents[1] / "engine"))

import agent
import tools

dataset = Path(sys.argv[1])
output = Path(sys.argv[2])
tools.load_dataset(dataset)
model = os.environ["SPAGEIT_MODEL"]
graph = agent.create_fraud_agent(model, 0.1)
message = "Investigate only the synthetic sample. Flag transactions that merit human review, not confirmed fraud. Use the transaction tools and return no flags if there is insufficient evidence. Do not target an output quota. Finish by calling mark_fraudulent_transactions with any flagged IDs."
session_id = agent.generate_session_id()
callback = agent.CallbackHandler()
for _ in graph.stream({"messages": [("user", message)]}, config={"recursion_limit": 35, "callbacks": [callback], "metadata": {"langfuse_session_id": session_id}}, stream_mode="updates"):
    pass
valid = tools.get_all_transaction_ids()
flagged = [item for item in tools.get_flagged_transactions() if item in valid]
output.write_text(json.dumps({"flagged": flagged, "session": session_id}), encoding="utf-8")
agent.flush_langfuse()
