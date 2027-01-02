import { createRequire } from 'module'; const require = createRequire(import.meta.url);

// node_modules/@netlify/runtime-utils/dist/main.js
var getString = (input) => typeof input === "string" ? input : JSON.stringify(input);
var base64Decode = globalThis.Buffer ? (input) => Buffer.from(input, "base64").toString() : (input) => atob(input);
var base64Encode = globalThis.Buffer ? (input) => Buffer.from(getString(input)).toString("base64") : (input) => btoa(getString(input));
var UNIT_TO_MS = { ms: 1, s: 1e3, m: 60 * 1e3, h: 60 * 60 * 1e3, d: 24 * 60 * 60 * 1e3 };
var getEnvironment = () => {
  const { Deno, Netlify, process: process2 } = globalThis;
  return Netlify?.env ?? Deno?.env ?? {
    delete: (key) => delete process2?.env[key],
    get: (key) => process2?.env[key],
    has: (key) => Boolean(process2?.env[key]),
    set: (key, value) => {
      if (process2?.env) {
        process2.env[key] = value;
      }
    },
    toObject: () => process2?.env ?? {}
  };
};

// node_modules/@netlify/otel/dist/main.js
var GET_TRACER = "__netlify__getTracer";
var getTracer = (name, version) => {
  return globalThis[GET_TRACER]?.(name, version);
};
function withActiveSpan(tracer, name, optionsOrFn, contextOrFn, fn) {
  const func = typeof contextOrFn === "function" ? contextOrFn : typeof optionsOrFn === "function" ? optionsOrFn : fn;
  if (!func) {
    throw new Error("function to execute with active span is missing");
  }
  if (!tracer) {
    return func();
  }
  return tracer.withActiveSpan(name, optionsOrFn, contextOrFn, func);
}

// node_modules/@netlify/blobs/dist/chunk-SQCJ2S3G.js
var getEnvironmentContext = () => {
  const context = globalThis.netlifyBlobsContext || getEnvironment().get("NETLIFY_BLOBS_CONTEXT");
  if (typeof context !== "string" || !context) {
    return {};
  }
  const data = base64Decode(context);
  try {
    return JSON.parse(data);
  } catch {
  }
  return {};
};
var MissingBlobsEnvironmentError = class extends Error {
  constructor(requiredProperties) {
    super(
      `The environment has not been configured to use Netlify Blobs. To use it manually, supply the following properties when creating a store: ${requiredProperties.join(
        ", "
      )}`
    );
    this.name = "MissingBlobsEnvironmentError";
  }
};
var BASE64_PREFIX = "b64;";
var METADATA_HEADER_INTERNAL = "x-amz-meta-user";
var METADATA_HEADER_EXTERNAL = "netlify-blobs-metadata";
var METADATA_MAX_SIZE = 2 * 1024;
var encodeMetadata = (metadata) => {
  if (!metadata) {
    return null;
  }
  const encodedObject = base64Encode(JSON.stringify(metadata));
  const payload = `b64;${encodedObject}`;
  if (METADATA_HEADER_EXTERNAL.length + payload.length > METADATA_MAX_SIZE) {
    throw new Error("Metadata object exceeds the maximum size");
  }
  return payload;
};
var decodeMetadata = (header) => {
  if (!header?.startsWith(BASE64_PREFIX)) {
    return {};
  }
  const encodedData = header.slice(BASE64_PREFIX.length);
  const decodedData = base64Decode(encodedData);
  const metadata = JSON.parse(decodedData);
  return metadata;
};
var getMetadataFromResponse = (response) => {
  if (!response.headers) {
    return {};
  }
  const value = response.headers.get(METADATA_HEADER_EXTERNAL) || response.headers.get(METADATA_HEADER_INTERNAL);
  try {
    return decodeMetadata(value);
  } catch {
    throw new Error(
      "An internal error occurred while trying to retrieve the metadata for an entry. Please try updating to the latest version of the Netlify Blobs client."
    );
  }
};
var NF_ERROR = "x-nf-error";
var NF_REQUEST_ID = "x-nf-request-id";
var DEPLOY_STORE_PREFIX = "deploy:";
var SITE_STORE_PREFIX = "site:";
var isDeniedWrite = (res, { method, storeName }) => (res.status === 401 || res.status === 403) && (method === "put" || method === "delete") && storeName !== void 0 && !storeName.startsWith(DEPLOY_STORE_PREFIX);
var blobsErrorMessage = (res, context, responseBody) => {
  let details = res.headers.get(NF_ERROR) || `${res.status} status code`;
  if (res.headers.has(NF_REQUEST_ID)) {
    details += `, ID: ${res.headers.get(NF_REQUEST_ID)}`;
  }
  if (isDeniedWrite(res, context)) {
    const storeName = context.storeName?.startsWith(SITE_STORE_PREFIX) ? context.storeName.slice(SITE_STORE_PREFIX.length) : context.storeName;
    const summary = `Netlify Blobs could not write to store '${storeName}' (${details}).`;
    if (context.edgeAccess) {
      return summary;
    }
    return `${summary} Builds and build plugins can only write to deploy-specific stores: use 'getDeployStore' instead of 'getStore', or pass a 'token' with write access to the store. If this code is not running in a build, check that the token and site ID are valid. See https://docs.netlify.com/build/data-and-storage/netlify-blobs/#deploy-specific-stores`;
  }
  let message = `Netlify Blobs has generated an internal error (${details})`;
  if (!res.headers.get(NF_ERROR) && responseBody) {
    message += `: ${responseBody}`;
  }
  return message;
};
var BlobsInternalError = class extends Error {
  constructor(res, context = {}, responseBody) {
    super(blobsErrorMessage(res, context, responseBody));
    this.name = "BlobsInternalError";
    this.status = res.status;
    this.responseBody = responseBody;
  }
};
var createBlobsInternalError = async (res, context = {}) => {
  const responseBody = await res.clone().text().catch(() => void 0);
  return new BlobsInternalError(res, context, responseBody);
};
var discardBody = async (res) => {
  await res.body?.cancel().catch(() => {
  });
};
var collectIterator = async (iterator) => {
  const result = [];
  for await (const item of iterator) {
    result.push(item);
  }
  return result;
};
function withSpan(span, name, fn) {
  if (span) return fn(span);
  return withActiveSpan(getTracer(), name, (span2) => {
    return fn(span2);
  });
}
var BlobsConsistencyError = class extends Error {
  constructor() {
    super(
      `Netlify Blobs has failed to perform a read using strong consistency because the environment has not been configured with a 'uncachedEdgeURL' property`
    );
    this.name = "BlobsConsistencyError";
  }
};
var REGION_AUTO = "auto";
var regions = {
  "us-east-1": true,
  "us-east-2": true,
  "eu-central-1": true,
  "ap-southeast-1": true,
  "ap-southeast-2": true
};
var isValidRegion = (input) => Object.keys(regions).includes(input);
var InvalidBlobsRegionError = class extends Error {
  constructor(region) {
    super(
      `${region} is not a supported Netlify Blobs region. Supported values are: ${Object.keys(regions).join(", ")}.`
    );
    this.name = "InvalidBlobsRegionError";
  }
};
var DEFAULT_RETRY_DELAY = getEnvironment().get("NODE_ENV") === "test" ? 1 : 5e3;
var MIN_RETRY_DELAY = 1e3;
var MAX_RETRY = 5;
var RATE_LIMIT_HEADER = "X-RateLimit-Reset";
var fetchAndRetry = async (fetch, url, options, attemptsLeft = MAX_RETRY, getRetryUrl) => {
  try {
    const res = await fetch(url, options);
    const isRetryable = res.status === 429 || res.status >= 500 || getRetryUrl !== void 0 && res.status === 403;
    if (attemptsLeft > 0 && isRetryable) {
      await discardBody(res);
      const delay = getDelay(res.headers.get(RATE_LIMIT_HEADER));
      await sleep(delay);
      const retryUrl = getRetryUrl ? await getRetryUrl() : url;
      return fetchAndRetry(fetch, retryUrl, options, attemptsLeft - 1, getRetryUrl);
    }
    return res;
  } catch (error) {
    if (attemptsLeft === 0) {
      throw error;
    }
    const delay = getDelay();
    await sleep(delay);
    const retryUrl = getRetryUrl ? await getRetryUrl() : url;
    return fetchAndRetry(fetch, retryUrl, options, attemptsLeft - 1, getRetryUrl);
  }
};
var getDelay = (rateLimitReset) => {
  if (!rateLimitReset) {
    return DEFAULT_RETRY_DELAY;
  }
  return Math.max(Number(rateLimitReset) * 1e3 - Date.now(), MIN_RETRY_DELAY);
};
var sleep = (ms) => new Promise((resolve) => {
  setTimeout(resolve, ms);
});
var SIGNED_URL_ACCEPT_HEADER = "application/json;type=signed-url";
var Client = class {
  /**
   * Whether requests reach Blobs through the edge rather than the API. Only
   * runtime environments are given an edge URL.
   */
  get edgeAccess() {
    return this.edgeURL !== void 0;
  }
  constructor({ apiURL, consistency, edgeURL, fetch, region, siteID, token, uncachedEdgeURL }) {
    this.apiURL = apiURL;
    this.consistency = consistency ?? "eventual";
    this.edgeURL = edgeURL;
    this.fetch = fetch ?? globalThis.fetch;
    this.region = region;
    this.siteID = siteID;
    this.token = token;
    this.uncachedEdgeURL = uncachedEdgeURL;
    if (!this.fetch) {
      throw new Error(
        "Netlify Blobs could not find a `fetch` client in the global scope. You can either update your runtime to a version that includes `fetch` (like Node.js 18.0.0 or above), or you can supply your own implementation using the `fetch` property."
      );
    }
  }
  async getFinalRequest({
    consistency: opConsistency,
    key,
    metadata,
    method,
    parameters = {},
    storeName
  }) {
    const encodedMetadata = encodeMetadata(metadata);
    const consistency = opConsistency ?? this.consistency;
    let urlPath = `/${this.siteID}`;
    if (storeName) {
      urlPath += `/${storeName}`;
    }
    if (key) {
      urlPath += `/${key}`;
    }
    if (this.edgeURL) {
      if (consistency === "strong" && !this.uncachedEdgeURL) {
        throw new BlobsConsistencyError();
      }
      const headers = {
        authorization: `Bearer ${this.token}`
      };
      if (encodedMetadata) {
        headers[METADATA_HEADER_INTERNAL] = encodedMetadata;
      }
      if (this.region) {
        urlPath = `/region:${this.region}${urlPath}`;
      }
      const url2 = new URL(urlPath, consistency === "strong" ? this.uncachedEdgeURL : this.edgeURL);
      for (const key2 in parameters) {
        url2.searchParams.set(key2, parameters[key2]);
      }
      return {
        headers,
        url: url2.toString()
      };
    }
    const apiHeaders = { authorization: `Bearer ${this.token}` };
    const url = new URL(`/api/v1/blobs${urlPath}`, this.apiURL ?? "https://api.netlify.com");
    for (const key2 in parameters) {
      url.searchParams.set(key2, parameters[key2]);
    }
    if (this.region) {
      url.searchParams.set("region", this.region);
    }
    if (storeName === void 0 || key === void 0) {
      return {
        headers: apiHeaders,
        url: url.toString()
      };
    }
    if (encodedMetadata) {
      apiHeaders[METADATA_HEADER_EXTERNAL] = encodedMetadata;
    }
    if (method === "head" || method === "delete") {
      return {
        headers: apiHeaders,
        url: url.toString()
      };
    }
    const res = await this.fetch(url.toString(), {
      headers: { ...apiHeaders, accept: SIGNED_URL_ACCEPT_HEADER },
      method
    });
    if (res.status !== 200) {
      throw await createBlobsInternalError(res, { edgeAccess: this.edgeAccess, method, storeName });
    }
    const { url: signedURL } = await res.json();
    const userHeaders = encodedMetadata ? { [METADATA_HEADER_INTERNAL]: encodedMetadata } : void 0;
    return {
      headers: userHeaders,
      url: signedURL
    };
  }
  async makeRequest({
    body,
    conditions = {},
    consistency,
    headers: extraHeaders,
    key,
    metadata,
    method,
    parameters,
    storeName
  }) {
    const { headers: baseHeaders = {}, url } = await this.getFinalRequest({
      consistency,
      key,
      metadata,
      method,
      parameters,
      storeName
    });
    const headers = {
      ...baseHeaders,
      ...extraHeaders
    };
    if (method === "put") {
      headers["cache-control"] = "max-age=0, stale-while-revalidate=60";
    }
    if ("onlyIfMatch" in conditions && conditions.onlyIfMatch) {
      headers["if-match"] = conditions.onlyIfMatch;
    } else if ("onlyIfNew" in conditions && conditions.onlyIfNew) {
      headers["if-none-match"] = "*";
    }
    const options = {
      body,
      headers,
      method
    };
    if (body instanceof ReadableStream) {
      options.duplex = "half";
    }
    const usesSignedUrl = !this.edgeURL && key !== void 0 && storeName !== void 0 && method !== "head" && method !== "delete";
    let getRetryUrl;
    if (usesSignedUrl) {
      getRetryUrl = async () => {
        const finalRequest = await this.getFinalRequest({ consistency, key, metadata, method, parameters, storeName });
        return finalRequest.url;
      };
    }
    return fetchAndRetry(this.fetch, url, options, void 0, getRetryUrl);
  }
};
var getClientOptions = (options, contextOverride) => {
  const context = contextOverride ?? getEnvironmentContext();
  const siteID = context.siteID ?? options.siteID;
  const token = context.token ?? options.token;
  if (!siteID || !token) {
    throw new MissingBlobsEnvironmentError(["siteID", "token"]);
  }
  if (options.region !== void 0 && !isValidRegion(options.region)) {
    throw new InvalidBlobsRegionError(options.region);
  }
  const clientOptions = {
    apiURL: context.apiURL ?? options.apiURL,
    consistency: options.consistency,
    edgeURL: context.edgeURL ?? options.edgeURL,
    fetch: options.fetch,
    region: options.region,
    siteID,
    token,
    uncachedEdgeURL: context.uncachedEdgeURL ?? options.uncachedEdgeURL
  };
  return clientOptions;
};

// node_modules/@netlify/blobs/dist/main.js
var LEGACY_STORE_INTERNAL_PREFIX = "netlify-internal/legacy-namespace/";
var STATUS_OK = 200;
var STATUS_PRE_CONDITION_FAILED = 412;
var STATUS_CONFLICT = 409;
var Store = class _Store {
  constructor(options) {
    this.client = options.client;
    if ("deployID" in options) {
      _Store.validateDeployID(options.deployID);
      let name = DEPLOY_STORE_PREFIX + options.deployID;
      if (options.name) {
        name += `:${options.name}`;
      }
      this.name = name;
    } else if (options.name.startsWith(LEGACY_STORE_INTERNAL_PREFIX)) {
      const storeName = options.name.slice(LEGACY_STORE_INTERNAL_PREFIX.length);
      _Store.validateStoreName(storeName);
      this.name = storeName;
    } else {
      _Store.validateStoreName(options.name);
      this.name = SITE_STORE_PREFIX + options.name;
    }
  }
  async delete(key) {
    const res = await this.client.makeRequest({ key, method: "delete", storeName: this.name });
    await discardBody(res);
    if (![200, 204, 404].includes(res.status)) {
      throw new BlobsInternalError(res, {
        edgeAccess: this.client.edgeAccess,
        method: "delete",
        storeName: this.name
      });
    }
  }
  async deleteAll() {
    let totalDeletedBlobs = 0;
    let hasMore = true;
    while (hasMore) {
      const res = await this.client.makeRequest({ method: "delete", storeName: this.name });
      if (res.status !== 200) {
        await discardBody(res);
        throw new BlobsInternalError(res, {
          edgeAccess: this.client.edgeAccess,
          method: "delete",
          storeName: this.name
        });
      }
      const data = await res.json();
      if (typeof data.blobs_deleted !== "number") {
        throw new BlobsInternalError(res);
      }
      totalDeletedBlobs += data.blobs_deleted;
      hasMore = typeof data.has_more === "boolean" && data.has_more;
    }
    return {
      deletedBlobs: totalDeletedBlobs
    };
  }
  async get(key, options) {
    return withSpan(options?.span, "blobs.get", async (span) => {
      const { consistency, type } = options ?? {};
      span?.setAttributes({
        "blobs.store": this.name,
        "blobs.key": key,
        "blobs.type": type,
        "blobs.method": "GET",
        "blobs.consistency": consistency
      });
      const res = await this.client.makeRequest({
        consistency,
        key,
        method: "get",
        storeName: this.name
      });
      span?.setAttributes({
        "blobs.response.body.size": res.headers.get("content-length") ?? void 0,
        "blobs.response.status": res.status
      });
      if (res.status === 404) {
        await discardBody(res);
        return null;
      }
      if (res.status !== 200) {
        await discardBody(res);
        throw new BlobsInternalError(res);
      }
      if (type === void 0 || type === "text") {
        return res.text();
      }
      if (type === "arrayBuffer") {
        return res.arrayBuffer();
      }
      if (type === "blob") {
        return res.blob();
      }
      if (type === "json") {
        return res.json();
      }
      if (type === "stream") {
        return res.body;
      }
      await discardBody(res);
      throw new BlobsInternalError(res);
    });
  }
  async getMetadata(key, options = {}) {
    return withSpan(options?.span, "blobs.getMetadata", async (span) => {
      span?.setAttributes({
        "blobs.store": this.name,
        "blobs.key": key,
        "blobs.method": "HEAD",
        "blobs.consistency": options.consistency
      });
      const res = await this.client.makeRequest({
        consistency: options.consistency,
        key,
        method: "head",
        storeName: this.name
      });
      span?.setAttributes({
        "blobs.response.status": res.status
      });
      if (res.status === 404) {
        return null;
      }
      if (res.status !== 200 && res.status !== 304) {
        throw new BlobsInternalError(res);
      }
      const etag = res?.headers.get("etag") ?? void 0;
      const metadata = getMetadataFromResponse(res);
      const result = {
        etag,
        metadata
      };
      return result;
    });
  }
  async getWithMetadata(key, options) {
    return withSpan(options?.span, "blobs.getWithMetadata", async (span) => {
      const { consistency, etag: requestETag, type } = options ?? {};
      const headers = requestETag ? { "if-none-match": requestETag } : void 0;
      span?.setAttributes({
        "blobs.store": this.name,
        "blobs.key": key,
        "blobs.method": "GET",
        "blobs.consistency": options?.consistency,
        "blobs.type": type,
        "blobs.request.etag": requestETag
      });
      const res = await this.client.makeRequest({
        consistency,
        headers,
        key,
        method: "get",
        storeName: this.name
      });
      const responseETag = res?.headers.get("etag") ?? void 0;
      span?.setAttributes({
        "blobs.response.body.size": res.headers.get("content-length") ?? void 0,
        "blobs.response.etag": responseETag,
        "blobs.response.status": res.status
      });
      if (res.status === 404) {
        await discardBody(res);
        return null;
      }
      if (res.status !== 200 && res.status !== 304) {
        await discardBody(res);
        throw new BlobsInternalError(res);
      }
      const metadata = getMetadataFromResponse(res);
      const result = {
        etag: responseETag,
        metadata
      };
      if (res.status === 304 && requestETag) {
        return { data: null, ...result };
      }
      if (type === void 0 || type === "text") {
        return { data: await res.text(), ...result };
      }
      if (type === "arrayBuffer") {
        return { data: await res.arrayBuffer(), ...result };
      }
      if (type === "blob") {
        return { data: await res.blob(), ...result };
      }
      if (type === "json") {
        return { data: await res.json(), ...result };
      }
      if (type === "stream") {
        return { data: res.body, ...result };
      }
      await discardBody(res);
      throw new Error(`Invalid 'type' property: ${type}. Expected: arrayBuffer, blob, json, stream, or text.`);
    });
  }
  list(options = {}) {
    return withSpan(options.span, "blobs.list", (span) => {
      span?.setAttributes({
        "blobs.store": this.name,
        "blobs.method": "GET",
        "blobs.list.paginate": options.paginate ?? false
      });
      const iterator = this.getListIterator(options);
      if (options.paginate) {
        return iterator;
      }
      return collectIterator(iterator).then(
        (items) => items.reduce(
          (acc, item) => ({
            blobs: [...acc.blobs, ...item.blobs],
            directories: [...acc.directories, ...item.directories]
          }),
          { blobs: [], directories: [] }
        )
      );
    });
  }
  async set(key, data, options = {}) {
    return withSpan(options.span, "blobs.set", async (span) => {
      span?.setAttributes({
        "blobs.store": this.name,
        "blobs.key": key,
        "blobs.method": "PUT",
        "blobs.data.size": typeof data == "string" ? data.length : data instanceof Blob ? data.size : data.byteLength,
        "blobs.data.type": typeof data == "string" ? "string" : data instanceof Blob ? "blob" : "arrayBuffer",
        "blobs.atomic": Boolean(options.onlyIfMatch ?? options.onlyIfNew)
      });
      _Store.validateKey(key);
      const conditions = _Store.getConditions(options);
      const res = await this.client.makeRequest({
        conditions,
        body: data,
        key,
        metadata: options.metadata,
        method: "put",
        storeName: this.name
      });
      const etag = res.headers.get("etag") ?? "";
      span?.setAttributes({
        "blobs.response.etag": etag,
        "blobs.response.status": res.status
      });
      if (conditions) {
        if (res.status === STATUS_PRE_CONDITION_FAILED || res.status === STATUS_CONFLICT) {
          await discardBody(res);
          return { modified: false };
        }
        if (res.ok) {
          await discardBody(res);
          return { etag, modified: true };
        }
        throw await createBlobsInternalError(res, {
          edgeAccess: this.client.edgeAccess,
          method: "put",
          storeName: this.name
        });
      }
      if (res.status === STATUS_OK) {
        await discardBody(res);
        return {
          etag,
          modified: true
        };
      }
      throw await createBlobsInternalError(res, {
        edgeAccess: this.client.edgeAccess,
        method: "put",
        storeName: this.name
      });
    });
  }
  async setJSON(key, data, options = {}) {
    return withSpan(options.span, "blobs.setJSON", async (span) => {
      span?.setAttributes({
        "blobs.store": this.name,
        "blobs.key": key,
        "blobs.method": "PUT",
        "blobs.data.type": "json",
        "blobs.atomic": Boolean(options.onlyIfMatch ?? options.onlyIfNew)
      });
      _Store.validateKey(key);
      const conditions = _Store.getConditions(options);
      const payload = JSON.stringify(data);
      const headers = {
        "content-type": "application/json"
      };
      const res = await this.client.makeRequest({
        conditions,
        body: payload,
        headers,
        key,
        metadata: options.metadata,
        method: "put",
        storeName: this.name
      });
      const etag = res.headers.get("etag") ?? "";
      span?.setAttributes({
        "blobs.response.etag": etag,
        "blobs.response.status": res.status
      });
      if (conditions) {
        if (res.status === STATUS_PRE_CONDITION_FAILED || res.status === STATUS_CONFLICT) {
          await discardBody(res);
          return { modified: false };
        }
        if (res.ok) {
          await discardBody(res);
          return { etag, modified: true };
        }
        throw await createBlobsInternalError(res, {
          edgeAccess: this.client.edgeAccess,
          method: "put",
          storeName: this.name
        });
      }
      if (res.status === STATUS_OK) {
        await discardBody(res);
        return {
          etag,
          modified: true
        };
      }
      throw await createBlobsInternalError(res, {
        edgeAccess: this.client.edgeAccess,
        method: "put",
        storeName: this.name
      });
    });
  }
  static formatListResultBlob(result) {
    if (!result.key) {
      return null;
    }
    return {
      etag: result.etag,
      key: result.key
    };
  }
  static getConditions(options) {
    if ("onlyIfMatch" in options && "onlyIfNew" in options) {
      throw new Error(
        `The 'onlyIfMatch' and 'onlyIfNew' options are mutually exclusive. Using 'onlyIfMatch' will make the write succeed only if there is an entry for the key with the given content, while 'onlyIfNew' will make the write succeed only if there is no entry for the key.`
      );
    }
    if ("onlyIfMatch" in options && options.onlyIfMatch) {
      if (typeof options.onlyIfMatch !== "string") {
        throw new Error(`The 'onlyIfMatch' property expects a string representing an ETag.`);
      }
      return {
        onlyIfMatch: options.onlyIfMatch
      };
    }
    if ("onlyIfNew" in options && options.onlyIfNew) {
      if (typeof options.onlyIfNew !== "boolean") {
        throw new Error(
          `The 'onlyIfNew' property expects a boolean indicating whether the write should fail if an entry for the key already exists.`
        );
      }
      return {
        onlyIfNew: true
      };
    }
  }
  static validateKey(key) {
    if (key === "") {
      throw new Error("Blob key must not be empty.");
    }
    if (key.startsWith("/") || key.startsWith("%2F")) {
      throw new Error("Blob key must not start with forward slash (/).");
    }
    if (new TextEncoder().encode(key).length > 600) {
      throw new Error(
        "Blob key must be a sequence of Unicode characters whose UTF-8 encoding is at most 600 bytes long."
      );
    }
  }
  static validateDeployID(deployID) {
    if (!/^\w{1,24}$/.test(deployID)) {
      throw new Error(`'${deployID}' is not a valid Netlify deploy ID.`);
    }
  }
  static validateStoreName(name) {
    if (name.includes("/") || name.includes("%2F")) {
      throw new Error("Store name must not contain forward slashes (/).");
    }
    if (new TextEncoder().encode(name).length > 64) {
      throw new Error(
        "Store name must be a sequence of Unicode characters whose UTF-8 encoding is at most 64 bytes long."
      );
    }
  }
  getListIterator(options) {
    const { client, name: storeName } = this;
    const parameters = {};
    if (options?.prefix) {
      parameters.prefix = options.prefix;
    }
    if (options?.directories) {
      parameters.directories = "true";
    }
    return {
      [Symbol.asyncIterator]() {
        let currentCursor = null;
        let done = false;
        return {
          async next() {
            return withSpan(options?.span, "blobs.list.next", async (span) => {
              span?.setAttributes({
                "blobs.store": storeName,
                "blobs.method": "GET",
                "blobs.list.paginate": options?.paginate ?? false,
                "blobs.list.done": done,
                "blobs.list.cursor": currentCursor ?? void 0
              });
              if (done) {
                return { done: true, value: void 0 };
              }
              const nextParameters = { ...parameters };
              if (currentCursor !== null) {
                nextParameters.cursor = currentCursor;
              }
              const res = await client.makeRequest({
                method: "get",
                parameters: nextParameters,
                storeName
              });
              span?.setAttributes({
                "blobs.response.status": res.status
              });
              let blobs = [];
              let directories = [];
              if (![200, 204, 404].includes(res.status)) {
                await discardBody(res);
                throw new BlobsInternalError(res);
              }
              if (res.status === 404) {
                await discardBody(res);
                done = true;
              } else {
                const page = await res.json();
                if (page.next_cursor) {
                  currentCursor = page.next_cursor;
                } else {
                  done = true;
                }
                blobs = (page.blobs ?? []).map(_Store.formatListResultBlob).filter(Boolean);
                directories = page.directories ?? [];
              }
              return {
                done: false,
                value: {
                  blobs,
                  directories
                }
              };
            });
          }
        };
      }
    };
  }
};
var getDeployStoreRegion = (clientOptions, context) => {
  if (clientOptions.region) {
    return clientOptions.region;
  }
  if (clientOptions.edgeURL || clientOptions.uncachedEdgeURL) {
    if (!context.primaryRegion) {
      throw new Error(
        "When accessing a deploy store, the Netlify Blobs client needs to be configured with a region, and one was not found in the environment. To manually set the region, set the `region` property in the store options. If you are using the Netlify CLI, you may have an outdated version; run `npm install -g netlify-cli@latest` to update and try again."
      );
    }
    return context.primaryRegion;
  }
  return REGION_AUTO;
};
var getStore = (input, options) => {
  if (typeof input === "string") {
    const contextOverride = options?.siteID && options?.token ? { siteID: options?.siteID, token: options?.token } : void 0;
    const clientOptions = getClientOptions(options ?? {}, contextOverride);
    const client = new Client(clientOptions);
    return new Store({ client, name: input });
  }
  if (typeof input?.name === "string") {
    const { name } = input;
    const contextOverride = input?.siteID && input?.token ? { siteID: input?.siteID, token: input?.token } : void 0;
    const clientOptions = getClientOptions(input, contextOverride);
    if (!name) {
      throw new MissingBlobsEnvironmentError(["name"]);
    }
    const client = new Client(clientOptions);
    return new Store({ client, name });
  }
  if (typeof input?.deployID === "string") {
    const context = getEnvironmentContext();
    const clientOptions = getClientOptions(input, context);
    const { deployID } = input;
    if (!deployID) {
      throw new MissingBlobsEnvironmentError(["deployID"]);
    }
    clientOptions.region = getDeployStoreRegion(clientOptions, context);
    const client = new Client(clientOptions);
    return new Store({ client, deployID });
  }
  throw new Error(
    "The `getStore` method requires the name of the store as a string or as the `name` property of an options object"
  );
};

// src/tj.mjs
import crypto from "node:crypto";
var ADMIN_ID = "cristian-guerrero";
var ADMIN_NAME = "Cristian Guerrero";
var ADMIN_PASS = () => process.env.ADMIN_PASS || "Tallerdejazz";
var INST = ["piano", "guitar", "bass", "voice", "ukulele"];
var fam = (v) => v === "guitar" || v === "bass" || v === "voice" || v === "ukulele" ? v : ["piano", "grand", "rhodes", "velvet"].includes(v) ? "piano" : null;
var INSTA = { piano: "el piano. El\xEDgelo", guitar: "la guitarra. El\xEDgela", bass: "el bajo. El\xEDgelo", voice: "la voz. El\xEDgela", ukulele: "el ukelele. El\xEDgelo" };
var DAY = 864e5;
var J = (o, s = 200) => new Response(JSON.stringify(o), { status: s, headers: { "content-type": "application/json; charset=utf-8", "cache-control": "no-store" } });
var okId = (id) => typeof id === "string" && /^[a-z0-9-]{3,60}$/.test(id);
var slug = (a, b) => (String(a || "") + " " + String(b || "")).normalize("NFD").replace(/[\u0300-\u036f]/g, "").toLowerCase().replace(/[^a-z0-9]+/g, "-").replace(/^-|-$/g, "").slice(0, 60);
var cap = (v) => String(v || "").trim().replace(/\s+/g, " ").toLowerCase().replace(new RegExp("(^|[\\s-])(\\p{L})", "gu"), (m, a, b) => a + b.toUpperCase()).slice(0, 30);
var hash = (pass, salt) => crypto.createHash("sha256").update(salt + ":" + String(pass)).digest("hex");
var same = (a, b) => {
  const x = Buffer.from(a), y = Buffer.from(b);
  return x.length === y.length && crypto.timingSafeEqual(x, y);
};
var day = (d) => d.toISOString().slice(0, 10);
function sums(T) {
  const now = Date.now();
  let td = 0, t7 = 0, t30 = 0, tot = 0;
  const k0 = day(/* @__PURE__ */ new Date());
  for (const d in T || {}) {
    const s = +T[d] || 0, age = (now - /* @__PURE__ */ new Date(d + "T12:00:00Z")) / DAY;
    tot += s;
    if (d === k0) td += s;
    if (age < 7) t7 += s;
    if (age < 30) t30 += s;
  }
  return { td, t7, t30, tot };
}
var tkOf = (r) => {
  try {
    return Object.keys(JSON.parse((r.data || {})["tj-done"] || "{}")).filter((k) => k.startsWith("task:")).map((k) => k.slice(5)).slice(0, 300);
  } catch (e) {
    return [];
  }
};
var pub = (r) => r && { tk: tkOf(r), hasNote: !!r.note, id: r.id, name: r.name, inst: fam(r.inst), unlock: r.unlock || 1, level: r.level, pct: r.pct, done: r.done, updated: r.updated, created: r.created, lastLogin: r.lastLogin, prog: r.prog || null, nvis: (r.visits || []).length, page: r.page || null, pageT: r.pageT || null, lastVisit: (r.visits || []).slice(-1)[0] || null, admin: !!r.admin, ...sums(r.time) };
function addVisit(rec, v) {
  if (!v || !/^[a-z0-9]{8,32}$/.test(String(v.sid || ""))) return;
  const now = Date.now(), cl = (x, a, b) => Math.max(a, Math.min(b, +x || 0));
  const start = now - cl(v.ago, 0, 2 * DAY), end = now - cl(v.idle, 0, 2 * DAY), act = cl(v.act, 0, 86400);
  const L = rec.visits = Array.isArray(rec.visits) ? rec.visits : [];
  const o = L.find((x) => x.sid === v.sid);
  if (o) {
    o.end = Math.max(o.end, end);
    o.act = Math.max(o.act, act);
  } else {
    L.push({ sid: v.sid, start, end: Math.max(start, end), act, inst: fam(v.inst) || rec.inst || null });
    if (L.length > 4e3) L.splice(0, L.length - 4e3);
  }
}
function cleanProg(p) {
  if (!p || typeof p !== "object") return null;
  const lv = Array.isArray(p.lv) ? p.lv.slice(0, 6).map((x) => Math.max(0, Math.min(100, +x || 0))) : [];
  const sec = {};
  for (const k in p.sec || {}) {
    const a = p.sec[k];
    if (String(k).length < 40 && Array.isArray(a)) sec[k] = [Math.max(0, +a[0] || 0), Math.max(0, +a[1] || 0)];
  }
  const recent = Array.isArray(p.recent) ? p.recent.slice(0, 15).map((x) => [String(x[0] || "").slice(0, 60), String(x[1] || "").slice(0, 120), +x[2] || 0]) : [];
  const el = p.el && typeof p.el === "object" ? { days: Math.max(0, +p.el.days || 0), streak: Math.max(0, +p.el.streak || 0), last: String(p.el.last || "").slice(0, 10) } : null;
  return { lv, sec, recent, el };
}
var tj_default = async (req) => {
  const store = getStore({ name: "taller-jazz", consistency: "strong" });
  const url = new URL(req.url);
  let body = {};
  if (req.method === "POST") {
    const txt = await req.text();
    if (txt.length > 55e5) return J({ error: "Datos demasiado grandes" }, 413);
    try {
      body = JSON.parse(txt || "{}");
    } catch {
      return J({ error: "JSON inv\xE1lido" }, 400);
    }
  }
  const op = body.op || url.searchParams.get("op");
  const token = body.token || req.headers.get("x-token") || "";
  const getU = (id) => store.get("u/" + id, { type: "json" }).catch(() => null);
  async function session() {
    if (!/^[a-f0-9]{48}$/.test(token)) return null;
    const s = await store.get("s/" + token, { type: "json" }).catch(() => null);
    if (!s || s.exp < Date.now()) return null;
    return s;
  }
  if (op === "ping") return J({ ok: true, accounts: true });
  if (op === "login") {
    const id = slug(body.first, body.last), pass = String(body.pass || "");
    if (!okId(id) || !pass) return J({ error: "Escribe tu nombre, tu apellido y tu clave." }, 400);
    let rec;
    if (id === ADMIN_ID) {
      if (!same(hash(pass, "admin"), hash(ADMIN_PASS(), "admin"))) return J({ error: "La clave no es correcta." }, 401);
      rec = await getU(ADMIN_ID) || { id: ADMIN_ID, name: ADMIN_NAME, admin: true, created: Date.now(), time: {}, data: {} };
      rec.admin = true;
    } else {
      rec = await getU(id);
      if (!rec) return J({ error: "Ese nombre no est\xE1 registrado. P\xEDdele a tu profesor que te cree en el taller." }, 404);
      if (!rec.salt || !same(hash(pass, rec.salt), rec.hash)) return J({ error: "La clave no es correcta." }, 401);
    }
    if (!rec.admin && !INST.includes(body.inst)) return J({ error: "Elige el instrumento al que vas a entrar." }, 400);
    if (rec.inst) rec.inst = fam(rec.inst);
    if (!rec.admin && rec.inst && rec.inst !== body.inst) return J({ error: "Este no es tu instrumento: el tuyo es " + (INSTA[rec.inst] || "otro") + " y vuelve a entrar.", code: "inst", inst: rec.inst }, 403);
    if (!rec.admin && !rec.inst) rec.inst = body.inst;
    rec.lastLogin = Date.now();
    await store.setJSON("u/" + id, rec);
    const t = crypto.randomBytes(24).toString("hex");
    await store.setJSON("s/" + t, { id, admin: !!rec.admin, exp: Date.now() + 60 * DAY });
    return J({ token: t, id, name: rec.name, admin: !!rec.admin, inst: fam(rec.inst), unlock: rec.unlock || 1, rec: { data: rec.data || {}, time: rec.time || {} } });
  }
  const S = await session();
  if (!S) return J({ error: "Tu sesi\xF3n termin\xF3: vuelve a entrar (401)" }, 401);
  if (op === "me") {
    const r = await getU(S.id);
    if (!r) return J({ error: "Usuario borrado (401)" }, 401);
    return J({ id: r.id, name: r.name, admin: !!r.admin, inst: fam(r.inst), unlock: r.unlock || 1, rec: { data: r.data || {}, time: r.time || {} } });
  }
  if (op === "logout") {
    await store.delete("s/" + token);
    return J({ ok: true });
  }
  if (op === "save") {
    const prev = await getU(S.id);
    if (!prev) return J({ error: "Usuario borrado (401)" }, 401);
    const time = { ...prev.time || {} };
    for (const d in body.time || {}) if (/^\d{4}-\d{2}-\d{2}$/.test(d)) time[d] = Math.max(time[d] || 0, Math.min(86400, +body.time[d] || 0));
    const rec = {
      ...prev,
      data: body.data && typeof body.data === "object" ? body.data : prev.data || {},
      time,
      level: +body.level || prev.level || null,
      pct: Math.max(0, Math.min(100, +body.pct || 0)),
      done: +body.done || 0,
      prog: cleanProg(body.prog) || prev.prog || null,
      updated: Date.now()
    };
    {
      const dk = (/* @__PURE__ */ new Date()).toLocaleDateString("en-CA", { timeZone: "America/Bogota" });
      const pd = { ...prev.pctDay || {} };
      pd[dk] = Math.max(pd[dk] || 0, rec.pct);
      const ks = Object.keys(pd).sort();
      while (ks.length > 400) delete pd[ks.shift()];
      rec.pctDay = pd;
      const dd = { ...prev.doneDay || {} };
      dd[dk] = Math.max(dd[dk] || 0, rec.done);
      rec.doneDay = dd;
    }
    addVisit(rec, body.visit);
    if (typeof body.page === "string") {
      rec.page = body.page.slice(0, 120);
      rec.pageT = Date.now();
    }
    await store.setJSON("u/" + S.id, rec);
    return J({ ok: true });
  }
  if (op === "mytasks") {
    const r = await getU(S.id);
    const T = await store.get("cfg/tasks", { type: "json" }).catch(() => null);
    const f = r ? fam(r.inst) : null;
    const list = (T && T.list || []).filter((t) => !t.to || t.to === "all" || Array.isArray(t.to) && (t.to.includes(S.id) || f && t.to.includes("inst:" + f))).map((t) => ({ id: t.id, t: t.t, d: t.d || "", href: t.href || "", due: t.due || null, created: t.created || null }));
    return J({ tasks: list });
  }
  if (!S.admin) return J({ error: "Solo el administrador puede hacer esto (403)" }, 403);
  if (op === "list") {
    const { blobs } = await store.list({ prefix: "u/" });
    const users = [];
    const staff = [];
    for (const b of blobs) {
      const r = await store.get(b.key, { type: "json" });
      if (!r) continue;
      if (r.admin) {
        if (r.id !== ADMIN_ID) staff.push({ id: r.id, name: r.name, lastLogin: r.lastLogin || null });
      } else users.push(pub(r));
    }
    return J({ users, staff, now: Date.now() });
  }
  if (op === "visits") {
    const { blobs } = await store.list({ prefix: "u/" });
    const users = [];
    for (const b of blobs) {
      const r = await store.get(b.key, { type: "json" });
      if (r && !r.admin) users.push({ id: r.id, name: r.name, inst: fam(r.inst), visits: r.visits || [] });
    }
    return J({ users });
  }
  if (op === "plan") {
    const p = await store.get("cfg/plan", { type: "json" }).catch(() => null);
    return J({ plan: p || null });
  }
  if (op === "planSave") {
    const p = body.plan;
    if (!p || typeof p !== "object" || JSON.stringify(p).length > 2e5) return J({ error: "Calendario inv\xE1lido" }, 400);
    await store.setJSON("cfg/plan", { ...p, by: S.id, at: Date.now() });
    return J({ ok: true });
  }
  if (op === "tasks") {
    const T = await store.get("cfg/tasks", { type: "json" }).catch(() => null);
    return J({ tasks: T && T.list || [] });
  }
  if (op === "tasksSave") {
    const L = body.tasks;
    if (!Array.isArray(L) || L.length > 300 || JSON.stringify(L).length > 15e4) return J({ error: "Tareas inv\xE1lidas" }, 400);
    const clean = L.map((t) => ({ id: String(t.id || "").slice(0, 40), t: String(t.t || "").slice(0, 200), d: String(t.d || "").slice(0, 1e3), href: /^#[\w\-:.%]*$/.test(t.href || "") ? t.href : "", due: /^\d{4}-\d{2}-\d{2}$/.test(t.due || "") ? t.due : null, to: t.to === "all" ? "all" : Array.isArray(t.to) ? t.to.filter((x) => typeof x === "string").slice(0, 200).map((x) => x.slice(0, 60)) : "all", created: t.created || Date.now() })).filter((t) => t.id && t.t);
    await store.setJSON("cfg/tasks", { list: clean, at: Date.now(), by: S.id });
    return J({ ok: true, tasks: clean });
  }
  if (op === "note") {
    if (!okId(body.id)) return J({ error: "id inv\xE1lido" }, 400);
    const r = await getU(body.id);
    if (!r) return J({ error: "No existe" }, 404);
    r.note = String(body.text || "").slice(0, 4e3);
    r.noteAt = Date.now();
    await store.setJSON("u/" + r.id, r);
    return J({ ok: true });
  }
  if (op === "user") {
    if (!okId(body.id)) return J({ error: "id inv\xE1lido" }, 400);
    const r = await getU(body.id);
    return J({ rec: r && { ...pub(r), time: r.time, data: r.data, pctDay: r.pctDay || {}, doneDay: r.doneDay || {}, note: r.note || "", noteAt: r.noteAt || null, visits: (r.visits || []).slice(-400) } });
  }
  if (op === "create") {
    const first = cap(body.first), last = cap(body.last), id = slug(first, last), pass = String(body.pass || "12345");
    if (first.length < 2 || last.length < 2 || !okId(id)) return J({ error: "Escribe nombre y apellido." }, 400);
    if (id === ADMIN_ID) return J({ error: "Ese nombre es el del administrador." }, 400);
    if (await getU(id)) return J({ error: "Ya existe un estudiante con ese nombre y apellido." }, 409);
    if (pass.length < 4) return J({ error: "La clave debe tener al menos 4 caracteres." }, 400);
    const salt = crypto.randomBytes(12).toString("hex");
    await store.setJSON("u/" + id, { id, name: first + " " + last, salt, hash: hash(pass, salt), inst: body.admin ? null : fam(body.inst), admin: !!body.admin, created: Date.now(), time: {}, data: {} });
    return J({ ok: true, id });
  }
  if (op === "update") {
    if (!okId(body.id) || body.id === ADMIN_ID) return J({ error: "id inv\xE1lido" }, 400);
    const r = await getU(body.id);
    if (!r) return J({ error: "No existe" }, 404);
    if (body.pass != null) {
      if (String(body.pass).length < 4) return J({ error: "La clave debe tener al menos 4 caracteres." }, 400);
      r.salt = crypto.randomBytes(12).toString("hex");
      r.hash = hash(String(body.pass), r.salt);
    }
    if (body.inst !== void 0) r.inst = fam(body.inst);
    if (body.admin !== void 0) r.admin = !!body.admin;
    if (body.unlock !== void 0) r.unlock = Math.max(1, Math.min(6, Math.round(+body.unlock) || 1));
    if (body.reset) {
      r.data = {};
      r.time = {};
      r.pct = 0;
      r.done = 0;
      r.level = null;
      r.prog = null;
      r.visits = [];
      r.pctDay = {};
      r.doneDay = {};
    }
    await store.setJSON("u/" + body.id, r);
    return J({ ok: true });
  }
  if (op === "backup") {
    const { blobs } = await store.list({ prefix: "u/" });
    const users = [];
    for (const b of blobs) {
      const r = await store.get(b.key, { type: "json" });
      if (r) users.push(r);
    }
    return J({ app: "taller-de-jazz", version: 1, date: (/* @__PURE__ */ new Date()).toISOString(), users });
  }
  if (op === "restore") {
    const list = Array.isArray(body.users) ? body.users : null;
    if (!list) return J({ error: "El archivo no es una copia del taller." }, 400);
    let n = 0, skipped = 0;
    for (const r of list) {
      if (!r || !okId(r.id)) {
        skipped++;
        continue;
      }
      const cur = await getU(r.id);
      if (cur && !body.overwrite) {
        const time = { ...r.time || {} };
        for (const d in cur.time || {}) time[d] = Math.max(time[d] || 0, cur.time[d] || 0);
        const vis = [...r.visits || []];
        for (const v of cur.visits || []) {
          const o = vis.find((x) => x.sid === v.sid);
          if (o) {
            o.end = Math.max(o.end, v.end);
            o.act = Math.max(o.act, v.act);
          } else vis.push(v);
        }
        vis.sort((a, b) => a.start - b.start);
        await store.setJSON("u/" + r.id, { ...r, ...cur, time, visits: vis, data: { ...r.data || {}, ...cur.data || {} } });
      } else await store.setJSON("u/" + r.id, r);
      n++;
    }
    return J({ ok: true, restored: n, skipped });
  }
  if (op === "delete") {
    if (!okId(body.id) || body.id === ADMIN_ID) return J({ error: "id inv\xE1lido" }, 400);
    await store.delete("u/" + body.id);
    return J({ ok: true });
  }
  return J({ error: "operaci\xF3n desconocida" }, 400);
};
export {
  tj_default as default
};
