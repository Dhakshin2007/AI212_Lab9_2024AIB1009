import ray
import os
from fastapi import FastAPI
from pydantic import BaseModel
from ortools.linear_solver import pywraplp
from fastapi.middleware.cors import CORSMiddleware

app = FastAPI()

# Add CORS middleware
app.add_middleware(
    CORSMiddleware,
    allow_origins=["*"],
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)

# Initialize Ray
# In containerized environments, use restricted resources
if not ray.is_initialized():
    ray.init(num_cpus=1, object_store_memory=100 * 1024 * 1024, _temp_dir="/tmp/ray")

class OptimizationRequest(BaseModel):
    a: float
    b: float

@ray.remote
class OptimizationWorker:
    def solve(self, a, b):
        # Create the linear solver with the GLOP backend.
        solver = pywraplp.Solver.CreateSolver('GLOP')
        if not solver:
            return {"error": "Solver not found"}

        # Define variables
        x = solver.NumVar(0, solver.infinity(), 'x')
        y = solver.NumVar(0, solver.infinity(), 'y')

        # Define constraints
        # 2X + Y <= 10
        solver.Add(2 * x + y <= 10)
        # X + 3Y <= 12
        solver.Add(x + 3 * y <= 12)

        # Define objective function: Maximize Z = aX + bY
        solver.Maximize(a * x + b * y)

        # Solve the problem
        status = solver.Solve()

        if status == pywraplp.Solver.OPTIMAL:
            return {
                "status": "Optimal",
                "Z": solver.Objective().Value(),
                "X": x.solution_value(),
                "Y": y.solution_value(),
                "worker_id": os.getpid()
            }
        else:
            return {"status": "No optimal solution found"}

# Create multiple Ray workers
num_workers = 3
workers = [OptimizationWorker.remote() for _ in range(num_workers)]

@app.get("/")
def read_root():
    return {"message": "Welcome to the Distributed Optimization API"}

@app.post("/optimize")
async def optimize(request: OptimizationRequest):
    # Distributed load balancing across Ray workers
    worker_index = int(abs(request.a + request.b)) % num_workers
    worker = workers[worker_index]
    
    # Execute remote task
    result_ref = worker.solve.remote(request.a, request.b)
    result = await result_ref
    
    return result

if __name__ == "__main__":
    import uvicorn
    uvicorn.run(app, host="0.0.0.0", port=8000)
