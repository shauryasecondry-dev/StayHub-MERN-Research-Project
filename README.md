# StayHub-MERN-Research-Project
# StayHub: Design and Performance Evaluation of Network-Aware API Communication Strategies in Full-Stack Web Development

**Project Type:** Academic Research and Full-Stack Web Development  
**Application:** StayHub – Accommodation Listing Platform  
**Technology:** MERN Stack (MongoDB, Express.js, React.js, Node.js)

---

## 1. Project Overview

StayHub is a full-stack accommodation listing web application developed using the MERN technology stack. The application allows users to register, authenticate, browse accommodation listings, search and filter properties, view listing details, create and manage their own listings, and interact with reviews.

This project also serves as the experimental platform for an academic research study titled:

**“Design and Performance Evaluation of Network-Aware API Communication Strategies in Full-Stack Web Development.”**

The research investigates how selected API communication and frontend resource optimization techniques influence application performance under different simulated network latency conditions.

Two configurations of the application are included to support comparative evaluation:

- **Version A – Unoptimized Baseline:** The baseline configuration used as the reference for performance comparisons.
- **Version B – Optimized Configuration:** The configuration incorporating selected network-aware API and frontend optimization techniques.

The purpose is not to assume that optimization always improves performance, but to measure its actual effects through controlled experiments.

## 2. Research Aim

The primary aim of this research is to design, implement, and evaluate selected network-aware API communication strategies in a full-stack web application.

The study examines the relationship between API response behavior, network latency, response payload size, caching mechanisms, and frontend resource loading.

It also evaluates whether commonly used optimization techniques produce measurable improvements under the tested conditions.

## 3. Research Objectives

1. Develop a full-stack accommodation listing application using the MERN stack.
2. Establish a baseline application configuration for performance comparison.
3. Implement selected API and frontend optimization techniques.
4. Evaluate application behavior under different simulated network latency conditions.
5. Measure response time and response-size characteristics.
6. Examine HTTP caching and ETag-based conditional requests.
7. Evaluate the impact of response compression on transferred payload size.
8. Compare the observed performance of baseline and optimized configurations.
9. Identify the limitations and trade-offs associated with the evaluated techniques.

## 4. Optimization Techniques Evaluated

The optimized configuration includes six selected techniques:

| Technique | Purpose |
|---|---|
| Pagination | Limits the number of listing records returned in an API response. |
| Server-side search | Moves listing search processing to the backend. |
| Debounced search | Reduces unnecessary search requests while users type. |
| Response compression | Reduces the size of transferred response data. |
| Cache and ETag handling | Supports conditional requests and reduces repeated response-body transfers. |
| Lazy image loading | Defers loading images until they are needed in the viewing experience. |

These techniques address different parts of the application communication process. Their effects are evaluated separately where the available experiments permit.

## 5. Technology Stack

### Frontend
- React 18
- React Router
- Vite
- JavaScript
- CSS

### Backend
- Node.js
- Express.js 4
- REST API architecture

### Database
- MongoDB
- Mongoose

### Authentication
- JSON Web Tokens (JWT)
- bcryptjs

### Optional Image Management
- Cloudinary integration

### Performance Evaluation
- Node.js benchmark scripts
- Browser-based test scripts
- Simulated network latency
- HTTP response measurements

## 6. Repository Structure

```text
StayHub-MERN-Research-Project/
│
├── version-a-unoptimized/
│   ├── frontend/
│   ├── backend/
│   ├── bench.js
│   ├── load-bench.js
│   ├── browser.py
│   ├── test.js
│   ├── package.json
│   └── .env.example
│
├── version-b-optimized/
│   ├── frontend/
│   ├── backend/
│   ├── bench.js
│   ├── load-bench.js
│   ├── browser.py
│   ├── test.js
│   ├── package.json
│   └── .env.example
│
├── README.md
└── .gitignore
```

The two directories represent baseline and optimized configurations of the same application implementation. They are not two unrelated applications.

## 7. Experimental Methodology

The performance evaluation compares Version A and Version B under three simulated network latency conditions:

- 0 ms
- 50 ms
- 100 ms

The main benchmark consisted of:

- 2 application configurations
- 3 latency conditions
- 3 trials per configuration and condition
- 30 requests per trial

This produced **540 main benchmark requests**.

The evaluation considered response-time measurements, including median and 95th-percentile response time, as well as server-side processing measurements where available.

Additional experiments examined compression, ETag-based conditional requests, and pagination behavior.

The recorded execution order was 100 ms, 50 ms, and 0 ms. The experiment order was not randomized, which is acknowledged as a methodological limitation.

## 8. Experimental Results

### 8.1 Main Response-Time Comparison

The following table presents the observed median response times from the main benchmark.

| Simulated latency | Version A median | Version B median |
|---|---:|---:|
| 0 ms | 6.54 ms | 7.39 ms |
| 50 ms | 59.97 ms | 60.15 ms |
| 100 ms | 109.84 ms | 110.97 ms |

The results show that Version B did not achieve a lower median response time than Version A in these three tested conditions.

The results therefore demonstrate that enabling optimization techniques does not automatically guarantee an improvement in overall response time.

### 8.2 Compression Evaluation

The compression experiment evaluated the response payload using the 291-record dataset snapshot.

| Measurement | Observed size |
|---|---:|
| Decoded response body | 172,331 bytes |
| Version A encoded body | 172,331 bytes |
| Version B Brotli-encoded body | 6,456 bytes |
| Observed reduction | 96.25% |

The compression experiment showed a substantial reduction in encoded response-body size when Brotli compression was enabled.

This finding concerns payload size and should not be interpreted as an equivalent reduction in total application response time.

### 8.3 ETag and Conditional Request Evaluation

The ETag experiments examined repeated conditional requests using standard and custom ETag handling.

| Experiment | HTTP 304 responses | Median time | Response body |
|---|---:|---:|---:|
| Standard ETag | 30/30 | 3.163 ms | 0 bytes |
| Custom ETag | 30/30 | 5.247 ms | 0 bytes |

Both tests returned HTTP 304 Not Modified for all 30 requests.

The response body was not retransmitted in these conditional requests. However, server-side processing still occurred. The separately recorded server-processing medians were 2.51 ms and 4.56 ms, respectively.

This illustrates the distinction between reducing transferred response data and eliminating server processing.

### 8.4 Pagination Evaluation

The optimized configuration returned 12 listing records per page in the recorded pagination tests.

Three trial median response times were:

- Trial 1: 6.12 ms
- Trial 2: 5.57 ms
- Trial 3: 5.75 ms

The corresponding server-side median measurements were 4.12 ms, 3.94 ms, and 3.90 ms.

These pagination measurements should be interpreted separately because a paginated response does not contain the same amount of data as an unpaginated response. They should not be treated as a direct equal-payload comparison with Version A.

## 9. Key Research Observations

The experiments produced several important observations:

1. The optimized configuration did not consistently reduce median response time in the main benchmark.
2. Brotli compression substantially reduced the encoded response-body size in the compression experiment.
3. ETag-based conditional requests returned HTTP 304 responses without retransmitting the response body.
4. Conditional requests still involved server-side processing.
5. Pagination limited the number of listing records returned per request.
6. The performance impact of individual techniques depends on the measurement being considered, the request conditions, and the response payload.

The findings emphasize the importance of measuring individual performance characteristics rather than relying on a general assumption that an optimized configuration must always be faster.

## 10. Testing and Verification

The project includes automated test and benchmark scripts in both application directories.

The recorded verification included:

- 15 out of 15 API tests passing for Version A.
- 15 out of 15 API tests passing for Version B.
- Successful frontend production builds.
- Local MongoDB-based testing.
- Benchmark experiments under the specified latency conditions.
- Compression and ETag-specific experiments.

These checks represent the recorded local verification. They do not establish that every optional external integration or production deployment has been successfully tested.

## 11. Limitations

The following limitations should be considered when interpreting the results:

- The main benchmark used a limited number of trials and requests.
- The execution order of latency conditions was not randomized.
- The results represent the tested local environment and should not be generalized to every deployment environment.
- Pagination results are not directly comparable to responses containing the full listing dataset.
- Compression results describe encoded payload size rather than total application performance.
- ETag requests still require server-side validation and processing.
- Cloudinary upload functionality has not been confirmed as part of the final verification.
- The experiments used local MongoDB rather than a fully deployed cloud database environment.
- Dependency security review and further production testing are still required.

## 12. Running the Project Locally

### Prerequisites

- Node.js 18 or later
- npm
- MongoDB local installation or MongoDB Atlas account

### Step 1: Clone the Repository

```bash
git clone https://github.com/YOUR-USERNAME/StayHub-MERN-Research-Project.git
cd StayHub-MERN-Research-Project
```

Replace `YOUR-USERNAME` with your GitHub username.

### Step 2: Choose an Application Version

For the baseline configuration:

```bash
cd version-a-unoptimized
```

For the optimized configuration:

```bash
cd version-b-optimized
```

### Step 3: Install Dependencies

```bash
npm ci
```

### Step 4: Configure Environment Variables

Copy `.env.example` to `.env` and provide your own configuration values.

Required configuration includes:

- `MONGO_URL` – MongoDB connection string
- `JWT_SECRET` – a secure random authentication secret
- `PORT` – optional server port

Cloudinary credentials are optional and only needed when enabling its image-upload integration.

**Never commit `.env` files, database passwords, API keys, or other credentials to GitHub.**

### Step 5: Start the Backend

```bash
npm run dev:server
```

### Step 6: Start the Frontend

Open a separate terminal in the same version directory:

```bash
npm run dev
```

Open the local Vite address displayed in the terminal, normally:

```text
http://localhost:5173
```

For a production-style local run:

```bash
npm run build
npm start
```

Refer to each version's package scripts and README for the exact available commands.

## 13. Academic Significance

This project demonstrates the implementation and experimental evaluation of API communication and frontend optimization techniques in a practical full-stack application.

Rather than presenting optimization as an automatic improvement, the research evaluates its measurable effects across response time, payload size, and conditional request behavior.

The project can serve as a practical reference for students and developers studying full-stack development, REST API performance, network-aware application design, and web optimization.

## 14. Future Scope

Potential extensions include:

- Repeating experiments with randomized execution order.
- Increasing the number of trials and benchmark requests.
- Testing across additional network conditions.
- Evaluating performance on a deployed cloud environment.
- Measuring frontend loading and image performance in greater depth.
- Evaluating database indexing and query performance.
- Performing a fresh dependency security audit before production deployment.

## 15. Research Information

**Research Title:**  
Design and Performance Evaluation of Network-Aware API Communication Strategies in Full-Stack Web Development

**Application:** StayHub

**Research Platform:** MERN Stack

The separate academic manuscript is intentionally not included in this public code repository.

## 16. License

No open-source license has currently been assigned to this repository. Unless a license is added, the code remains subject to its applicable copyright restrictions.
