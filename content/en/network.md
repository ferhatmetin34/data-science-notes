## Why does this matter?

Almost every step of a data pipeline talks over a network: pulling data from an API, connecting to a database, writing files to cloud storage, sending messages to Kafka. When something goes wrong, the error messages are in the network's language too: "connection refused", "timeout", "DNS resolution failed", "403 Forbidden", "SSL certificate verify failed".

To understand these messages, the basic network concepts are enough. On this page we look at how one computer finds another, how it connects, how it says what it wants, and how it proves who it is.

> **In real life:** Think about sending a parcel. The **IP address** is the building's address. The **port** is the flat number: different services live in different flats of the same building. **DNS** is an address book: write "Coffee Shop" and it gives you the street address. The **HTTP request** is the shipping slip: it says what you want, who it's from and what's inside. The **API key** is the ID you show the guard at the door.

## Client and server

Most conversations on the internet are between two sides:

- **Client:** the side that starts the request. Your browser, your Python script, a mobile app.
- **Server:** the side that waits for requests and answers. A website, an API, a database.

The same program can be a client in one conversation and a server in another. For example, the coffee shop's API is a server to the phone app, and a client when it asks the payment provider something.

## IP address: a computer's address

Every device on a network has an **IP address**. The most common form, IPv4, is four numbers separated by dots, each between 0 and 255: `192.168.1.5`.

- Each number is 8 bits, so 32 bits in total: $2^{32} \approx 4.3$ billion addresses. That isn't enough for the world, so longer **IPv6** addresses (`2001:db8::1`) are also used.
- **Private addresses** are valid only inside a company's or a home's internal network and can't be reached directly from the internet: `10.x.x.x`, `172.16.x.x` to `172.31.x.x`, and `192.168.x.x`.
- `127.0.0.1` (**localhost**) is always the computer itself.

**CIDR notation.** When building a network in the cloud you see things like `10.0.1.0/24`. The number after the slash says how many bits of the address are fixed.

**By hand:** `/24` → 24 of 32 bits fixed, 8 free. The free bits give $2^{8} = $ **256** addresses: `10.0.1.0` to `10.0.1.255`. `/16` means $2^{16} = 65{,}536$ addresses. The smaller the number, the bigger the network.

## DNS: from name to address

People remember names like `api.kahve.com`; computers talk with IP addresses. **DNS** (Domain Name System) turns a name into an IP address.

```bash
$ nslookup api.kahve.com
Address: 93.184.216.34
```

Answers are cached for a while (**TTL**). That's why, when a server's IP changes, some clients may keep going to the old address for a while.

## Ports: different services on the same machine

Several programs can run on one server. The **port** number (0 to 65,535) says which one you want to talk to.

| Port | Service | Where you see it in data engineering |
|---|---|---|
| 22 | SSH | Connecting to a server |
| 80 | HTTP | Unencrypted web |
| 443 | HTTPS | Encrypted web and almost every API |
| 5432 | PostgreSQL | Database connection |
| 3306 | MySQL | Database connection |
| 6379 | Redis | Cache |
| 9092 | Kafka | Message queue |
| 8080 | Airflow web UI, test servers | Local development |

A connection address is usually written as `host:port`: `postgres://user@10.0.1.12:5432/sales`.

**"Connection refused" versus "timeout":**

- **Connection refused:** you reached the machine but no program is listening on that port. You get the error quickly. The service is probably not running or the port is wrong.
- **Timeout:** no answer came at all. Usually a **firewall** is in the way or the IP is wrong. In the cloud the most common cause is a security group that doesn't allow that port.

## TCP, TLS and HTTP: the journey of a request

When you write `requests.get("https://api.kahve.com/products")` in Python, this happens behind the scenes:

1. **DNS:** the IP address for `api.kahve.com` is found.
2. **TCP connection:** client and server set up a connection in which messages are delivered in order and complete. This takes one round trip (**round-trip time**, **RTT**).
3. **TLS handshake:** for HTTPS, the two sides agree on an encryption key, and the server proves its identity with its certificate. In modern TLS this also takes about one RTT.
4. **HTTP request and response:** the request is sent, the server processes it, the response comes back. One RTT plus the server's working time.

**Hand-worked example.** The server is in another European city, RTT = 40 ms. DNS takes 20 ms, the server's processing time is 30 ms.

- First request: 20 (DNS) + 40 (TCP) + 40 (TLS) + 40 (request and response) + 30 (server) = **170 ms**
- Second request on the same connection: 40 + 30 = **70 ms**

For 1,000 requests: opening a new connection every time takes about 1,000 × 150 = 150 seconds (even with the DNS answer cached). Reusing the connection takes about 1,000 × 70 = 70 seconds. In Python the way to do this is `requests.Session()`.

<!-- sim:netlab -->

**TCP and UDP.** TCP checks that every packet arrives, resends lost ones and keeps the order. Databases, HTTP and Kafka use TCP. UDP does no checking; it's faster but packets can be lost. DNS queries and video calls use UDP.

## HTTP: the language of requests

An HTTP request has four parts:

```
POST /products HTTP/1.1                 ← method and address
Host: api.kahve.com                     ← headers
Authorization: Bearer eyJhbGciOi...
Content-Type: application/json

{"name": "Latte", "price": 110}         ← body
```

The response is similar: a status code, headers and a body.

### Methods

| Method | What it does | Example | Safe? | Idempotent? |
|---|---|---|---|---|
| **GET** | Read data | `GET /products/2` | Yes | Yes |
| **POST** | Create a new record | `POST /products` | No | **No** |
| **PUT** | Replace the whole record | `PUT /products/2` | No | Yes |
| **PATCH** | Change part of the record | `PATCH /products/2 {"price": 95}` | No | Usually yes |
| **DELETE** | Delete the record | `DELETE /products/2` | No | Yes |

- **Safe:** doesn't change data on the server.
- **Idempotent:** sending the same request once or ten times gives the same outcome.

This distinction is very important for retries. GET, PUT and DELETE can be retried safely. If a POST is retried, **two orders** may be created. That's why APIs like payment APIs ask for an `Idempotency-Key` header on POST requests: a second request with the same key isn't treated as a new operation.

### Status codes

| Group | Meaning | Common ones |
|---|---|---|
| **2xx** | Success | 200 OK, 201 Created, 204 No Content |
| **3xx** | Redirect elsewhere | 301 Moved Permanently, 304 Not Modified |
| **4xx** | The client's fault | 400 Bad Request, 401 Unauthorized, 403 Forbidden, 404 Not Found, 429 Too Many Requests |
| **5xx** | The server's fault | 500 Internal Server Error, 502 Bad Gateway, 503 Service Unavailable, 504 Gateway Timeout |

Short rule: for **4xx**, fix your request; for **5xx** (and 429), wait and retry.

**401 versus 403:** 401 means "I don't know you": the token is missing or expired. 403 means "I know you, but you're not allowed to do this".

## REST: organizing resources by address

**REST** is the most common way to design an API. The core idea: everything is a **resource** (a product, an order, a customer) and every resource has an address. The method says what to do.

| Request | Meaning |
|---|---|
| `GET /products` | List all products |
| `GET /products/2` | Get product number 2 |
| `POST /products` | Add a new product |
| `PATCH /products/2` | Change one field of product 2 |
| `DELETE /products/2` | Delete product 2 |
| `GET /customers/7/orders?status=open` | Open orders of customer 7 |

Addresses contain no verbs (not `/deleteProduct`, but `DELETE /products/2`). Filtering and paging use query parameters (`?status=open&page=2`). Data usually travels as **JSON**.

Below you can talk to a small REST API. Ask for a product that doesn't exist, POST with a missing field, or try an unsupported method, and see which status code comes back.

<!-- fig:restlab -->

### Alternatives to REST

| | REST | gRPC | GraphQL | Webhook |
|---|---|---|---|---|
| How it works | Resource addresses + HTTP methods, JSON | Like calling a function; binary format | The client sends one address a query saying "I want these fields" | The server sends a request to **your** address when an event happens |
| Strength | Simple, supported everywhere | Fast, strictly typed, streaming | No fetching too much or too little | No need to keep asking (polling) |
| Typical use | Public APIs | Between internal microservices | Mobile and web front ends | "Payment completed" notifications |

**Polling versus webhooks.** Asking the API every 10 seconds whether a payment is done means 8,640 requests a day. For most payments the answer is "nothing yet". With a webhook, the payment provider sends a single request to your address when the payment completes.

## Authentication: proving who you are

| Method | How it works | When? |
|---|---|---|
| **API key** | A fixed key is sent with every request (`X-API-Key: abc123`) | Simple server-to-server access |
| **Basic auth** | Username and password sent with every request | Old systems; only over HTTPS |
| **Bearer token** | A short-lived token is sent (`Authorization: Bearer ...`) | Most modern APIs |
| **OAuth 2.0** | A standard flow for getting the token | Access on behalf of another user, large platforms |

**Two common OAuth 2.0 flows:**

- **Client credentials** (machine to machine): the pipeline uses its own `client_id` and `client_secret` to get an **access token** from the token server. The token is usually valid for 1 hour; when it expires, a new one is fetched.
- **Authorization code** (on behalf of a user): the "Sign in with Google" screen. The user grants permission, and the app gets a limited access token for them without ever seeing their password. The extent of the permission (**scope**) is set, for example "read the calendar only".

```python
import os, requests, time

def get_token():
    r = requests.post("https://auth.payments.com/oauth/token", timeout=30, data={
        "grant_type": "client_credentials",
        "client_id": os.environ["PAY_CLIENT_ID"],
        "client_secret": os.environ["PAY_CLIENT_SECRET"],
        "scope": "payments:read"})
    r.raise_for_status()
    j = r.json()
    return j["access_token"], time.time() + j["expires_in"] - 60   # renew 1 min early

token, expires = get_token()
session = requests.Session()                      # reuses the connection
session.headers["Authorization"] = f"Bearer {token}"
if time.time() > expires:
    token, expires = get_token()
    session.headers["Authorization"] = f"Bearer {token}"
```

**Why is HTTPS a must?** With unencrypted HTTP, anyone in between (someone on the same café Wi-Fi, a network device) can read the request and steal the token. TLS both encrypts the traffic and, with the certificate, proves you're really talking to the right server. Turning off certificate checks with `verify=False` removes this protection.

## Where you meet it in ML and data engineering

| Situation | Network concept |
|---|---|
| Serving a model as an API | REST endpoint (`POST /predict`), JSON, status codes |
| Can't connect to a cloud database | IP, port, firewall, security group |
| The pipeline gets slow at night | RTT, connection reuse, rate limits |
| Pulling data from a SaaS tool | OAuth, token renewal, pagination |
| Fast communication between microservices | gRPC |
| Event-based data collection | Webhooks |

## Problems and fixes

**1. "Connection timed out".**
- *Detect:* test the connection with `nc -zv host 5432` or `curl -v`; check whether other hosts are reachable from the same machine.
- *Fix:* make sure the firewall or security group rules allow the source IP and port; check you're using the right IP.
- *Example:* you can't connect from a laptop to PostgreSQL in the cloud. The security group allows port 5432 only from the company network.

**2. The token expires and the pipeline gets 401 halfway.**
- *Detect:* the job's first hour is fine, then every request returns 401.
- *Fix:* track the token's expiry and renew it before it expires; on a 401, renew the token once and retry.
- *Example:* a 3-hour data pull stopped at minute 61 because of a 1-hour token.

**3. Records are duplicated when a POST is retried.**
- *Detect:* records with the same content and different ids in the target.
- *Fix:* use an `Idempotency-Key` header or take POST off the retry list; check with a unique key on the server side.
- *Example:* a payment request resent after a timeout charged the customer twice.

**4. Opening a new connection for every request slows the pipeline.**
- *Detect:* time per request is far above the processing time the server reports.
- *Fix:* reuse the connection with `requests.Session()`; use bulk endpoints if possible.
- *Example:* a 50,000-request job dropped from 2 hours to 50 minutes with a Session.

**5. Certificate error ("SSL: CERTIFICATE_VERIFY_FAILED").**
- *Detect:* the error message; inspect the certificate chain with `curl -v`.
- *Fix:* add the company proxy's certificate to the trusted certificates or update the system's certificate bundle. Don't use `verify=False`.
- *Example:* on the company network all HTTPS traffic goes through a proxy that uses its own certificate; Python doesn't recognize it.

## Common mistakes

- **Putting the API key in the URL** (`?api_key=...`). URLs are written to logs; the key should go in a header.
- **Retrying every 4xx error.** 400, 401, 403 and 404 don't get fixed by retrying.
- **"Fixing" a certificate error with `verify=False`.** This turns off the identity protection encryption provides.
- **Misunderstanding localhost.** Inside a Docker container, `localhost` is the container itself, not your computer.

## Test yourself

<details><summary><b>1. How many IP addresses are in the network <code>10.20.0.0/22</code>?</b></summary>

32 − 22 = 10 free bits. $2^{10} = $ **1,024** addresses.
</details>

<details><summary><b>2. RTT is 120 ms, DNS 20 ms, server processing 50 ms. How long do the first HTTPS request and a second request on the same connection take?</b></summary>

First request: 20 + 120 (TCP) + 120 (TLS) + 120 (request and response) + 50 = **430 ms**. Second request: 120 + 50 = **170 ms**.
</details>

<details><summary><b>3. You get 403 from an API. Will renewing the token fix it?</b></summary>

Most likely **no**. 403 means the server knows you, but you're not allowed to do this operation. Check the token's scope or the account's permissions. Renewing the token helps with 401.
</details>
