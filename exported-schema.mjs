import { PgDeleteSingleStep, PgExecutor, TYPES, assertPgClassSingleStep, makeRegistry, pgDeleteSingle, pgInsertSingle, pgSelectFromRecord, pgUpdateSingle, recordCodec, sqlValueWithCodec } from "@dataplan/pg";
import { ConnectionStep, EdgeStep, ObjectStep, __ValueStep, access, assertStep, bakedInputRuntime, connection, constant, context, createObjectAndApplyChildren, first, get as get2, inhibitOnNull, inspect, lambda, list, makeDecodeNodeId, markSyncAndSafe, object, specFromNodeId } from "grafast";
import { GraphQLBoolean, GraphQLEnumType, GraphQLError, GraphQLID, GraphQLInputObjectType, GraphQLInt, GraphQLInterfaceType, GraphQLList, GraphQLNonNull, GraphQLObjectType, GraphQLScalarType, GraphQLSchema, GraphQLString, Kind, specifiedDirectives } from "graphql";
import { sql } from "pg-sql2";
const EMPTY_OBJECT = Object.freeze({});
const Query_query_extensions = {
  __proto__: null,
  grafast: {
    plan() {
      return constant(EMPTY_OBJECT);
    }
  }
};
const rawNodeIdCodec = {
  name: "raw",
  encode: markSyncAndSafe(function rawEncode(value) {
    return typeof value === "string" ? value : null;
  }),
  decode: markSyncAndSafe(function rawDecode(value) {
    return typeof value === "string" ? value : null;
  })
};
const EMPTY_OBJECT2 = Object.freeze({});
const nodeIdHandler_Query = {
  typeName: "Query",
  codec: rawNodeIdCodec,
  match(specifier) {
    return specifier === "query";
  },
  getIdentifiers(_value) {
    return [];
  },
  getSpec() {
    return "irrelevant";
  },
  get() {
    return constant(EMPTY_OBJECT2);
  },
  plan() {
    return constant`query`;
  }
};
const base64JSONNodeIdCodec = {
  name: "base64JSON",
  encode: markSyncAndSafe(function base64JSONEncode(value) {
    return Buffer.from(JSON.stringify(value), "utf8").toString("base64");
  }),
  decode: markSyncAndSafe(function base64JSONDecode(value) {
    return JSON.parse(Buffer.from(value, "base64").toString("utf8"));
  })
};
const nodeIdCodecs = {
  __proto__: null,
  raw: rawNodeIdCodec,
  base64JSON: base64JSONNodeIdCodec,
  pipeString: {
    name: "pipeString",
    encode: markSyncAndSafe(function pipeStringEncode(value) {
      return Array.isArray(value) ? value.join("|") : null;
    }),
    decode: markSyncAndSafe(function pipeStringDecode(value) {
      return typeof value === "string" ? value.split("|") : null;
    })
  }
};
const Query_id_extensions = {
  __proto__: null,
  grafast: {
    plan($parent) {
      const specifier = nodeIdHandler_Query.plan($parent);
      return lambda(specifier, nodeIdCodecs[nodeIdHandler_Query.codec.name].encode);
    }
  }
};
const makeTableNodeIdHandler = ({
  typeName,
  nodeIdCodec,
  resource,
  identifier,
  pk,
  deprecationReason
}) => {
  return {
    typeName,
    codec: nodeIdCodec,
    plan($record) {
      return list([constant(identifier, !1), ...pk.map(attribute => $record.get(attribute))]);
    },
    getSpec($list) {
      return Object.fromEntries(pk.map((attribute, index) => [attribute, inhibitOnNull(access($list, [index + 1]))]));
    },
    getIdentifiers(value) {
      return value.slice(1);
    },
    get(spec) {
      return resource.get(spec);
    },
    match(obj) {
      return obj[0] === identifier;
    },
    deprecationReason
  };
};
const executor = new PgExecutor({
  name: "main",
  context() {
    const ctx = context();
    return object({
      pgSettings: ctx.get("pgSettings"),
      withPgClient: ctx.get("withPgClient")
    });
  }
});
const authorIdentifier = sql.identifier("public", "author");
const authorCodec = recordCodec({
  name: "author",
  identifier: authorIdentifier,
  attributes: {
    __proto__: null,
    id: {
      codec: TYPES.int,
      notNull: true,
      hasDefault: true,
      extensions: {
        __proto__: null,
        canSelect: true,
        canInsert: true,
        canUpdate: true
      }
    },
    name: {
      codec: TYPES.text,
      notNull: true,
      extensions: {
        __proto__: null,
        canSelect: true,
        canInsert: true,
        canUpdate: true,
        isIndexed: false
      }
    },
    bio: {
      codec: TYPES.text,
      extensions: {
        __proto__: null,
        canSelect: true,
        canInsert: true,
        canUpdate: true,
        isIndexed: false
      }
    }
  },
  extensions: {
    oid: "16387",
    isTableLike: true,
    pg: {
      serviceName: "main",
      schemaName: "public",
      name: "author"
    }
  },
  executor: executor
});
const postIdentifier = sql.identifier("public", "post");
const postCodec = recordCodec({
  name: "post",
  identifier: postIdentifier,
  attributes: {
    __proto__: null,
    id: {
      codec: TYPES.int,
      notNull: true,
      hasDefault: true,
      extensions: {
        __proto__: null,
        canSelect: true,
        canInsert: true,
        canUpdate: true
      }
    },
    author_id: {
      codec: TYPES.int,
      notNull: true,
      extensions: {
        __proto__: null,
        canSelect: true,
        canInsert: true,
        canUpdate: true,
        isIndexed: false
      }
    },
    title: {
      codec: TYPES.text,
      notNull: true,
      extensions: {
        __proto__: null,
        canSelect: true,
        canInsert: true,
        canUpdate: true,
        isIndexed: false
      }
    },
    body: {
      codec: TYPES.text,
      extensions: {
        __proto__: null,
        canSelect: true,
        canInsert: true,
        canUpdate: true,
        isIndexed: false
      }
    },
    created_at: {
      codec: TYPES.timestamptz,
      notNull: true,
      hasDefault: true,
      extensions: {
        __proto__: null,
        canSelect: true,
        canInsert: true,
        canUpdate: true,
        isIndexed: false
      }
    }
  },
  extensions: {
    oid: "16396",
    isTableLike: true,
    pg: {
      serviceName: "main",
      schemaName: "public",
      name: "post"
    }
  },
  executor: executor
});
const authorUniques = [{
  attributes: ["id"],
  isPrimary: true
}];
const author_resourceOptionsConfig = {
  executor: executor,
  name: "author",
  identifier: "main.public.author",
  from: authorIdentifier,
  codec: authorCodec,
  extensions: {
    pg: {
      serviceName: "main",
      schemaName: "public",
      name: "author"
    },
    canSelect: true,
    canInsert: true,
    canUpdate: true,
    canDelete: true
  },
  uniques: authorUniques
};
const postUniques = [{
  attributes: ["id"],
  isPrimary: true
}];
const post_resourceOptionsConfig = {
  executor: executor,
  name: "post",
  identifier: "main.public.post",
  from: postIdentifier,
  codec: postCodec,
  extensions: {
    pg: {
      serviceName: "main",
      schemaName: "public",
      name: "post"
    },
    canSelect: true,
    canInsert: true,
    canUpdate: true,
    canDelete: true
  },
  uniques: postUniques
};
const registry = makeRegistry({
  pgExecutors: {
    __proto__: null,
    main: executor
  },
  pgCodecs: {
    __proto__: null,
    int4: TYPES.int,
    text: TYPES.text,
    timestamptz: TYPES.timestamptz,
    author: authorCodec,
    post: postCodec
  },
  pgResources: {
    __proto__: null,
    author: author_resourceOptionsConfig,
    post: post_resourceOptionsConfig
  },
  pgRelations: {
    __proto__: null,
    author: {
      __proto__: null,
      postsByTheirAuthorId: {
        localCodec: authorCodec,
        remoteResourceOptions: post_resourceOptionsConfig,
        localAttributes: ["id"],
        remoteAttributes: ["author_id"],
        isReferencee: true,
        extensions: {
          __proto__: null,
          isIndexed: false
        }
      }
    },
    post: {
      __proto__: null,
      authorByMyAuthorId: {
        localCodec: postCodec,
        remoteResourceOptions: author_resourceOptionsConfig,
        localAttributes: ["author_id"],
        remoteAttributes: ["id"],
        isUnique: true
      }
    }
  }
});
const spec_resource_authorPgResource = registry.pgResources["author"];
const nodeIdHandler_Author = makeTableNodeIdHandler({
  typeName: "Author",
  identifier: "Author",
  nodeIdCodec: base64JSONNodeIdCodec,
  resource: spec_resource_authorPgResource,
  pk: authorUniques[0].attributes
});
const spec_resource_postPgResource = registry.pgResources["post"];
const nodeIdHandler_Post = makeTableNodeIdHandler({
  typeName: "Post",
  identifier: "Post",
  nodeIdCodec: base64JSONNodeIdCodec,
  resource: spec_resource_postPgResource,
  pk: postUniques[0].attributes
});
const nodeIdHandlerByTypeName = {
  __proto__: null,
  Query: nodeIdHandler_Query,
  Author: nodeIdHandler_Author,
  Post: nodeIdHandler_Post
};
const decodeNodeId = makeDecodeNodeId(Object.values(nodeIdHandlerByTypeName));
function findTypeNameMatch(specifier) {
  if (!specifier) return null;
  for (const [typeName, typeSpec] of Object.entries(nodeIdHandlerByTypeName)) {
    const value = specifier[typeSpec.codec.name];
    if (value != null && typeSpec.match(value)) return typeName;
  }
  return null;
}
export const Node = new GraphQLInterfaceType({
  name: "Node",
  description: "An object with a globally unique `ID`.",
  extensions: {
    __proto__: null,
    grafast: {
      planType($nodeId) {
        const $specifier = decodeNodeId($nodeId);
        return {
          $__typename: lambda($specifier, findTypeNameMatch, !0),
          planForType(type) {
            const spec = nodeIdHandlerByTypeName[type.name];
            if (spec) return spec.get(spec.getSpec(access($specifier, [spec.codec.name])));else throw Error(`Failed to find handler for ${type.name}`);
          }
        };
      }
    }
  },
  fields() {
    return {
      id: {
        description: "A globally unique identifier. Can be used in various places throughout the system to identify this single value.",
        type: new GraphQLNonNull(GraphQLID)
      }
    };
  }
});
const Query_node_extensions = {
  __proto__: null,
  grafast: {
    plan(_$root, fieldArgs) {
      return fieldArgs.getRaw("id");
    }
  }
};
const Author_id_extensions = {
  __proto__: null,
  grafast: {
    plan($parent) {
      const specifier = nodeIdHandler_Author.plan($parent);
      return lambda(specifier, nodeIdCodecs[nodeIdHandler_Author.codec.name].encode);
    }
  }
};
const Author_rowId_extensions_grafast_plan = $record => {
  return $record.get("id");
};
const Author_rowId_extensions = {
  __proto__: null,
  grafast: {
    plan: Author_rowId_extensions_grafast_plan
  }
};
export const Author = new GraphQLObjectType({
  name: "Author",
  extensions: {
    __proto__: null,
    grafast: {
      planType($specifier) {
        const spec = Object.create(null);
        for (const pkCol of authorUniques[0].attributes) spec[pkCol] = get2($specifier, pkCol);
        return spec_resource_authorPgResource.get(spec);
      },
      assertStep: assertPgClassSingleStep
    }
  },
  fields() {
    return {
      id: {
        description: "A globally unique identifier. Can be used in various places throughout the system to identify this single value.",
        type: new GraphQLNonNull(GraphQLID),
        extensions: Author_id_extensions
      },
      rowId: {
        type: new GraphQLNonNull(GraphQLInt),
        extensions: Author_rowId_extensions
      },
      name: {
        type: new GraphQLNonNull(GraphQLString)
      },
      bio: {
        type: GraphQLString
      }
    };
  },
  interfaces() {
    return [Node];
  }
});
const Query_authorByRowId_extensions = {
  __proto__: null,
  grafast: {
    plan(_$root, {
      $rowId
    }) {
      return spec_resource_authorPgResource.get({
        id: $rowId
      });
    }
  }
};
const Post_id_extensions = {
  __proto__: null,
  grafast: {
    plan($parent) {
      const specifier = nodeIdHandler_Post.plan($parent);
      return lambda(specifier, nodeIdCodecs[nodeIdHandler_Post.codec.name].encode);
    }
  }
};
const Post_rowId_extensions = {
  __proto__: null,
  grafast: {
    plan: Author_rowId_extensions_grafast_plan
  }
};
const Post_authorId_extensions = {
  __proto__: null,
  grafast: {
    plan($record) {
      return $record.get("author_id");
    }
  }
};
export const Datetime = new GraphQLScalarType({
  name: "Datetime",
  description: "A point in time as described by the [ISO\n8601](https://en.wikipedia.org/wiki/ISO_8601) and, if it has a timezone, [RFC\n3339](https://datatracker.ietf.org/doc/html/rfc3339) standards. Input values\nthat do not conform to both ISO 8601 and RFC 3339 may be coerced, which may lead\nto unexpected results.",
  serialize(value) {
    return "" + value;
  },
  parseValue(value) {
    return "" + value;
  },
  parseLiteral(ast) {
    if (ast.kind === Kind.STRING) return ast.value;
    throw new GraphQLError(`Datetime can only parse string values (kind='${ast.kind}')`);
  },
  extensions: {
    __proto__: null,
    grafast: {
      idempotent: true
    }
  }
});
const Post_createdAt_extensions = {
  __proto__: null,
  grafast: {
    plan($record) {
      return $record.get("created_at");
    }
  }
};
const Post_authorByAuthorId_extensions = {
  __proto__: null,
  grafast: {
    plan($record) {
      return spec_resource_authorPgResource.get({
        id: $record.get("author_id")
      });
    }
  }
};
export const Post = new GraphQLObjectType({
  name: "Post",
  extensions: {
    __proto__: null,
    grafast: {
      planType($specifier) {
        const spec = Object.create(null);
        for (const pkCol of postUniques[0].attributes) spec[pkCol] = get2($specifier, pkCol);
        return spec_resource_postPgResource.get(spec);
      },
      assertStep: assertPgClassSingleStep
    }
  },
  fields() {
    return {
      id: {
        description: "A globally unique identifier. Can be used in various places throughout the system to identify this single value.",
        type: new GraphQLNonNull(GraphQLID),
        extensions: Post_id_extensions
      },
      rowId: {
        type: new GraphQLNonNull(GraphQLInt),
        extensions: Post_rowId_extensions
      },
      authorId: {
        type: new GraphQLNonNull(GraphQLInt),
        extensions: Post_authorId_extensions
      },
      title: {
        type: new GraphQLNonNull(GraphQLString)
      },
      body: {
        type: GraphQLString
      },
      createdAt: {
        type: new GraphQLNonNull(Datetime),
        extensions: Post_createdAt_extensions
      },
      authorByAuthorId: {
        description: "Reads a single `Author` that is related to this `Post`.",
        type: Author,
        extensions: Post_authorByAuthorId_extensions
      }
    };
  },
  interfaces() {
    return [Node];
  }
});
const Query_postByRowId_extensions = {
  __proto__: null,
  grafast: {
    plan(_$root, {
      $rowId
    }) {
      return spec_resource_postPgResource.get({
        id: $rowId
      });
    }
  }
};
const specForHandlerCache = new Map();
function specForHandler(handler) {
  const existing = specForHandlerCache.get(handler);
  if (existing) return existing;
  const spec = markSyncAndSafe(function spec(nodeId) {
    if (nodeId == null) return null;
    try {
      const specifier = handler.codec.decode(nodeId);
      if (handler.match(specifier)) return specifier;
    } catch {}
    return null;
  }, `specifier_${handler.typeName}_${handler.codec.name}`);
  specForHandlerCache.set(handler, spec);
  return spec;
}
const nodeFetcher_Author = $nodeId => {
  const $decoded = lambda($nodeId, specForHandler(nodeIdHandler_Author));
  return nodeIdHandler_Author.get(nodeIdHandler_Author.getSpec($decoded));
};
const Query_author_extensions = {
  __proto__: null,
  grafast: {
    plan(_$parent, args) {
      const $nodeId = args.getRaw("id");
      return nodeFetcher_Author($nodeId);
    }
  }
};
const nodeFetcher_Post = $nodeId => {
  const $decoded = lambda($nodeId, specForHandler(nodeIdHandler_Post));
  return nodeIdHandler_Post.get(nodeIdHandler_Post.getSpec($decoded));
};
const Query_post_extensions = {
  __proto__: null,
  grafast: {
    plan(_$parent, args) {
      const $nodeId = args.getRaw("id");
      return nodeFetcher_Post($nodeId);
    }
  }
};
export const Cursor = new GraphQLScalarType({
  name: "Cursor",
  description: "A location in a connection that can be used for resuming pagination.",
  serialize(value) {
    return "" + value;
  },
  parseValue(value) {
    return "" + value;
  },
  parseLiteral(ast) {
    if (ast.kind === Kind.STRING) return ast.value;
    throw new GraphQLError(`Cursor can only parse string values (kind='${ast.kind}')`);
  },
  extensions: {
    __proto__: null,
    grafast: {
      idempotent: true
    }
  }
});
export const AuthorEdge = new GraphQLObjectType({
  name: "AuthorEdge",
  description: "A `Author` edge in the connection.",
  fields() {
    return {
      cursor: {
        description: "A cursor for use in pagination.",
        type: Cursor
      },
      node: {
        description: "The `Author` at the end of the edge.",
        type: Author
      }
    };
  }
});
export const PageInfo = new GraphQLObjectType({
  name: "PageInfo",
  description: "Information about pagination in a connection.",
  fields() {
    return {
      hasNextPage: {
        description: "When paginating forwards, are there more items?",
        type: new GraphQLNonNull(GraphQLBoolean)
      },
      hasPreviousPage: {
        description: "When paginating backwards, are there more items?",
        type: new GraphQLNonNull(GraphQLBoolean)
      },
      startCursor: {
        description: "When paginating backwards, the cursor to continue.",
        type: Cursor
      },
      endCursor: {
        description: "When paginating forwards, the cursor to continue.",
        type: Cursor
      }
    };
  }
});
const totalCountConnectionPlan = $connection => $connection.cloneSubplanWithoutPagination("aggregate").singleAsRecord().select(sql`count(*)`, TYPES.bigint, !1);
const AuthorConnection_totalCount_extensions = {
  __proto__: null,
  grafast: {
    plan: totalCountConnectionPlan
  }
};
export const AuthorConnection = new GraphQLObjectType({
  name: "AuthorConnection",
  description: "A connection to a list of `Author` values.",
  extensions: {
    __proto__: null,
    grafast: {
      assertStep: ConnectionStep
    }
  },
  fields() {
    return {
      nodes: {
        description: "A list of `Author` objects.",
        type: new GraphQLNonNull(new GraphQLList(Author))
      },
      edges: {
        description: "A list of edges which contains the `Author` and cursor to aid in pagination.",
        type: new GraphQLNonNull(new GraphQLList(AuthorEdge))
      },
      pageInfo: {
        description: "Information to aid in pagination.",
        type: new GraphQLNonNull(PageInfo)
      },
      totalCount: {
        description: "The count of *all* `Author` you could get from the connection.",
        type: new GraphQLNonNull(GraphQLInt),
        extensions: AuthorConnection_totalCount_extensions
      }
    };
  }
});
function applyFirstArg(_, $connection, arg) {
  $connection.setFirst(arg.getRaw());
}
const Query_allAuthors_first_extensions = {
  __proto__: null,
  grafast: {
    applyPlan: applyFirstArg
  }
};
function applyLastArg(_, $connection, val) {
  $connection.setLast(val.getRaw());
}
const Query_allAuthors_last_extensions = {
  __proto__: null,
  grafast: {
    applyPlan: applyLastArg
  }
};
function applyOffsetArg(_, $connection, val) {
  $connection.setOffset(val.getRaw());
}
const Query_allAuthors_offset_extensions = {
  __proto__: null,
  grafast: {
    applyPlan: applyOffsetArg
  }
};
function applyBeforeArg(_, $connection, val) {
  $connection.setBefore(val.getRaw());
}
const Query_allAuthors_before_extensions = {
  __proto__: null,
  grafast: {
    applyPlan: applyBeforeArg
  }
};
function applyAfterArg(_, $connection, val) {
  $connection.setAfter(val.getRaw());
}
const Query_allAuthors_after_extensions = {
  __proto__: null,
  grafast: {
    applyPlan: applyAfterArg
  }
};
function applyAttributeCondition(attributeCodec, $condition, val) {
  $condition.where({
    type: "attribute",
    attribute: "id",
    callback(expression) {
      return val === null ? sql`${expression} is null` : sql`${expression} = ${sqlValueWithCodec(val, attributeCodec)}`;
    }
  });
}
const AuthorCondition_rowId_extensions_grafast_apply = ($condition, val) => applyAttributeCondition(TYPES.int, $condition, val);
const AuthorCondition_rowId_extensions = {
  __proto__: null,
  grafast: {
    apply: AuthorCondition_rowId_extensions_grafast_apply
  }
};
export const AuthorCondition = new GraphQLInputObjectType({
  name: "AuthorCondition",
  description: "A condition to be used against `Author` object types. All fields are tested for equality and combined with a logical \u2018and.\u2019",
  isOneOf: undefined,
  fields() {
    return {
      rowId: {
        description: "Checks for equality with the object\u2019s `rowId` field.",
        type: GraphQLInt,
        extensions: AuthorCondition_rowId_extensions
      }
    };
  }
});
function qbWhereBuilder(qb) {
  return qb.whereBuilder();
}
const applyConditionArgToConnection = (_condition, $connection, arg) => {
  const $select = $connection.getSubplan();
  arg.apply($select, qbWhereBuilder);
};
const Query_allAuthors_condition_extensions = {
  __proto__: null,
  grafast: {
    applyPlan: applyConditionArgToConnection
  }
};
const AuthorOrderBy_extensions_grafast_apply3 = queryBuilder => {
  queryBuilder.orderBy({
    attribute: "id",
    direction: "ASC"
  });
  queryBuilder.setOrderIsUnique();
};
const AuthorOrderBy_extensions_grafast_apply4 = queryBuilder => {
  queryBuilder.orderBy({
    attribute: "id",
    direction: "DESC"
  });
  queryBuilder.setOrderIsUnique();
};
export const AuthorOrderBy = new GraphQLEnumType({
  name: "AuthorOrderBy",
  description: "Methods to use when ordering `Author`.",
  values: {
    __proto__: null,
    NATURAL: {
      value: "NATURAL"
    },
    PRIMARY_KEY_ASC: {
      value: "PRIMARY_KEY_ASC",
      extensions: {
        __proto__: null,
        grafast: {
          apply(queryBuilder) {
            authorUniques[0].attributes.forEach(attributeName => {
              queryBuilder.orderBy({
                attribute: attributeName,
                direction: "ASC"
              });
            });
            queryBuilder.setOrderIsUnique();
          }
        }
      }
    },
    PRIMARY_KEY_DESC: {
      value: "PRIMARY_KEY_DESC",
      extensions: {
        __proto__: null,
        grafast: {
          apply(queryBuilder) {
            authorUniques[0].attributes.forEach(attributeName => {
              queryBuilder.orderBy({
                attribute: attributeName,
                direction: "DESC"
              });
            });
            queryBuilder.setOrderIsUnique();
          }
        }
      }
    },
    ROW_ID_ASC: {
      value: "ROW_ID_ASC",
      extensions: {
        __proto__: null,
        grafast: {
          apply: AuthorOrderBy_extensions_grafast_apply3
        }
      }
    },
    ROW_ID_DESC: {
      value: "ROW_ID_DESC",
      extensions: {
        __proto__: null,
        grafast: {
          apply: AuthorOrderBy_extensions_grafast_apply4
        }
      }
    }
  }
});
const Query_allAuthors_orderBy_defaultValue = ["PRIMARY_KEY_ASC"];
function applyOrderByArgToConnection(parent, $connection, value) {
  const $select = $connection.getSubplan();
  value.apply($select);
}
const Query_allAuthors_orderBy_extensions = {
  __proto__: null,
  grafast: {
    applyPlan: applyOrderByArgToConnection
  }
};
const Query_allAuthors_extensions = {
  __proto__: null,
  grafast: {
    plan() {
      return connection(spec_resource_authorPgResource.find());
    }
  }
};
export const PostEdge = new GraphQLObjectType({
  name: "PostEdge",
  description: "A `Post` edge in the connection.",
  fields() {
    return {
      cursor: {
        description: "A cursor for use in pagination.",
        type: Cursor
      },
      node: {
        description: "The `Post` at the end of the edge.",
        type: Post
      }
    };
  }
});
const PostConnection_totalCount_extensions = {
  __proto__: null,
  grafast: {
    plan: totalCountConnectionPlan
  }
};
export const PostConnection = new GraphQLObjectType({
  name: "PostConnection",
  description: "A connection to a list of `Post` values.",
  extensions: {
    __proto__: null,
    grafast: {
      assertStep: ConnectionStep
    }
  },
  fields() {
    return {
      nodes: {
        description: "A list of `Post` objects.",
        type: new GraphQLNonNull(new GraphQLList(Post))
      },
      edges: {
        description: "A list of edges which contains the `Post` and cursor to aid in pagination.",
        type: new GraphQLNonNull(new GraphQLList(PostEdge))
      },
      pageInfo: {
        description: "Information to aid in pagination.",
        type: new GraphQLNonNull(PageInfo)
      },
      totalCount: {
        description: "The count of *all* `Post` you could get from the connection.",
        type: new GraphQLNonNull(GraphQLInt),
        extensions: PostConnection_totalCount_extensions
      }
    };
  }
});
const Query_allPosts_first_extensions = {
  __proto__: null,
  grafast: {
    applyPlan: applyFirstArg
  }
};
const Query_allPosts_last_extensions = {
  __proto__: null,
  grafast: {
    applyPlan: applyLastArg
  }
};
const Query_allPosts_offset_extensions = {
  __proto__: null,
  grafast: {
    applyPlan: applyOffsetArg
  }
};
const Query_allPosts_before_extensions = {
  __proto__: null,
  grafast: {
    applyPlan: applyBeforeArg
  }
};
const Query_allPosts_after_extensions = {
  __proto__: null,
  grafast: {
    applyPlan: applyAfterArg
  }
};
const PostCondition_rowId_extensions = {
  __proto__: null,
  grafast: {
    apply: AuthorCondition_rowId_extensions_grafast_apply
  }
};
export const PostCondition = new GraphQLInputObjectType({
  name: "PostCondition",
  description: "A condition to be used against `Post` object types. All fields are tested for equality and combined with a logical \u2018and.\u2019",
  isOneOf: undefined,
  fields() {
    return {
      rowId: {
        description: "Checks for equality with the object\u2019s `rowId` field.",
        type: GraphQLInt,
        extensions: PostCondition_rowId_extensions
      }
    };
  }
});
const Query_allPosts_condition_extensions = {
  __proto__: null,
  grafast: {
    applyPlan: applyConditionArgToConnection
  }
};
export const PostOrderBy = new GraphQLEnumType({
  name: "PostOrderBy",
  description: "Methods to use when ordering `Post`.",
  values: {
    __proto__: null,
    NATURAL: {
      value: "NATURAL"
    },
    PRIMARY_KEY_ASC: {
      value: "PRIMARY_KEY_ASC",
      extensions: {
        __proto__: null,
        grafast: {
          apply(queryBuilder) {
            postUniques[0].attributes.forEach(attributeName => {
              queryBuilder.orderBy({
                attribute: attributeName,
                direction: "ASC"
              });
            });
            queryBuilder.setOrderIsUnique();
          }
        }
      }
    },
    PRIMARY_KEY_DESC: {
      value: "PRIMARY_KEY_DESC",
      extensions: {
        __proto__: null,
        grafast: {
          apply(queryBuilder) {
            postUniques[0].attributes.forEach(attributeName => {
              queryBuilder.orderBy({
                attribute: attributeName,
                direction: "DESC"
              });
            });
            queryBuilder.setOrderIsUnique();
          }
        }
      }
    },
    ROW_ID_ASC: {
      value: "ROW_ID_ASC",
      extensions: {
        __proto__: null,
        grafast: {
          apply: AuthorOrderBy_extensions_grafast_apply3
        }
      }
    },
    ROW_ID_DESC: {
      value: "ROW_ID_DESC",
      extensions: {
        __proto__: null,
        grafast: {
          apply: AuthorOrderBy_extensions_grafast_apply4
        }
      }
    }
  }
});
const Query_allPosts_orderBy_defaultValue = ["PRIMARY_KEY_ASC"];
const Query_allPosts_orderBy_extensions = {
  __proto__: null,
  grafast: {
    applyPlan: applyOrderByArgToConnection
  }
};
const Query_allPosts_extensions = {
  __proto__: null,
  grafast: {
    plan() {
      return connection(spec_resource_postPgResource.find());
    }
  }
};
export const Query = new GraphQLObjectType({
  name: "Query",
  description: "The root query type which gives access points into the data universe.",
  extensions: {
    __proto__: null,
    grafast: {
      assertStep() {
        return !0;
      }
    }
  },
  fields() {
    return {
      query: {
        description: "Exposes the root query type nested one level down. This is helpful for Relay 1\nwhich can only query top level fields if they are in a particular form.",
        type: new GraphQLNonNull(Query),
        extensions: Query_query_extensions
      },
      id: {
        description: "The root query type must be a `Node` to work well with Relay 1 mutations. This just resolves to `query`.",
        type: new GraphQLNonNull(GraphQLID),
        extensions: Query_id_extensions
      },
      node: {
        description: "Fetches an object given its globally unique `ID`.",
        type: Node,
        args: {
          id: {
            description: "The globally unique `ID`.",
            type: new GraphQLNonNull(GraphQLID)
          }
        },
        extensions: Query_node_extensions
      },
      authorByRowId: {
        description: "Get a single `Author`.",
        type: Author,
        args: {
          rowId: {
            type: new GraphQLNonNull(GraphQLInt)
          }
        },
        extensions: Query_authorByRowId_extensions
      },
      postByRowId: {
        description: "Get a single `Post`.",
        type: Post,
        args: {
          rowId: {
            type: new GraphQLNonNull(GraphQLInt)
          }
        },
        extensions: Query_postByRowId_extensions
      },
      author: {
        description: "Reads a single `Author` using its globally unique `ID`.",
        type: Author,
        args: {
          id: {
            description: "The globally unique `ID` to be used in selecting a single `Author`.",
            type: new GraphQLNonNull(GraphQLID)
          }
        },
        extensions: Query_author_extensions
      },
      post: {
        description: "Reads a single `Post` using its globally unique `ID`.",
        type: Post,
        args: {
          id: {
            description: "The globally unique `ID` to be used in selecting a single `Post`.",
            type: new GraphQLNonNull(GraphQLID)
          }
        },
        extensions: Query_post_extensions
      },
      allAuthors: {
        description: "Reads and enables pagination through a set of `Author`.",
        type: AuthorConnection,
        args: {
          first: {
            description: "Only read the first `n` values of the set.",
            type: GraphQLInt,
            extensions: Query_allAuthors_first_extensions
          },
          last: {
            description: "Only read the last `n` values of the set.",
            type: GraphQLInt,
            extensions: Query_allAuthors_last_extensions
          },
          offset: {
            description: "Skip the first `n` values from our `after` cursor, an alternative to cursor\nbased pagination. May not be used with `last`.",
            type: GraphQLInt,
            extensions: Query_allAuthors_offset_extensions
          },
          before: {
            description: "Read all values in the set before (above) this cursor.",
            type: Cursor,
            extensions: Query_allAuthors_before_extensions
          },
          after: {
            description: "Read all values in the set after (below) this cursor.",
            type: Cursor,
            extensions: Query_allAuthors_after_extensions
          },
          condition: {
            description: "A condition to be used in determining which values should be returned by the collection.",
            type: AuthorCondition,
            extensions: Query_allAuthors_condition_extensions
          },
          orderBy: {
            description: "The method to use when ordering `Author`.",
            type: new GraphQLList(new GraphQLNonNull(AuthorOrderBy)),
            defaultValue: Query_allAuthors_orderBy_defaultValue,
            extensions: Query_allAuthors_orderBy_extensions
          }
        },
        extensions: Query_allAuthors_extensions
      },
      allPosts: {
        description: "Reads and enables pagination through a set of `Post`.",
        type: PostConnection,
        args: {
          first: {
            description: "Only read the first `n` values of the set.",
            type: GraphQLInt,
            extensions: Query_allPosts_first_extensions
          },
          last: {
            description: "Only read the last `n` values of the set.",
            type: GraphQLInt,
            extensions: Query_allPosts_last_extensions
          },
          offset: {
            description: "Skip the first `n` values from our `after` cursor, an alternative to cursor\nbased pagination. May not be used with `last`.",
            type: GraphQLInt,
            extensions: Query_allPosts_offset_extensions
          },
          before: {
            description: "Read all values in the set before (above) this cursor.",
            type: Cursor,
            extensions: Query_allPosts_before_extensions
          },
          after: {
            description: "Read all values in the set after (below) this cursor.",
            type: Cursor,
            extensions: Query_allPosts_after_extensions
          },
          condition: {
            description: "A condition to be used in determining which values should be returned by the collection.",
            type: PostCondition,
            extensions: Query_allPosts_condition_extensions
          },
          orderBy: {
            description: "The method to use when ordering `Post`.",
            type: new GraphQLList(new GraphQLNonNull(PostOrderBy)),
            defaultValue: Query_allPosts_orderBy_defaultValue,
            extensions: Query_allPosts_orderBy_extensions
          }
        },
        extensions: Query_allPosts_extensions
      }
    };
  },
  interfaces() {
    return [Node];
  }
});
function getClientMutationIdForCreatePlan($mutation) {
  return $mutation.getStepForKey("result").getMeta("clientMutationId");
}
const CreateAuthorPayload_clientMutationId_extensions = {
  __proto__: null,
  grafast: {
    plan: getClientMutationIdForCreatePlan
  }
};
function planCreatePayloadResult($object) {
  return $object.get("result");
}
const CreateAuthorPayload_author_extensions = {
  __proto__: null,
  grafast: {
    plan: planCreatePayloadResult
  }
};
const EMPTY_OBJECT3 = Object.freeze({});
function queryPlan() {
  return constant(EMPTY_OBJECT3);
}
const CreateAuthorPayload_query_extensions = {
  __proto__: null,
  grafast: {
    plan: queryPlan
  }
};
const CreateAuthorPayload_authorEdge_orderBy_defaultValue = ["PRIMARY_KEY_ASC"];
const getPgSelectSingleFromMutationResult = (resource, pkAttributes, $mutation) => {
  const $result = $mutation.getStepForKey("result", !0);
  if (!$result) return null;
  if ($result instanceof PgDeleteSingleStep) return pgSelectFromRecord($result.resource, $result.record());else {
    const spec = pkAttributes.reduce((memo, attributeName) => {
      memo[attributeName] = $result.get(attributeName);
      return memo;
    }, Object.create(null));
    return resource.find(spec);
  }
};
const pgMutationPayloadEdge = (resource, pkAttributes, $mutation, fieldArgs) => {
  const $select = getPgSelectSingleFromMutationResult(resource, pkAttributes, $mutation);
  if (!$select) return constant(null);
  fieldArgs.apply($select, "orderBy");
  const $connection = connection($select);
  return new EdgeStep($connection, first($connection));
};
const CreateAuthorPayload_authorEdge_extensions_grafast_plan = ($mutation, fieldArgs) => pgMutationPayloadEdge(spec_resource_authorPgResource, authorUniques[0].attributes, $mutation, fieldArgs);
const CreateAuthorPayload_authorEdge_extensions = {
  __proto__: null,
  grafast: {
    plan: CreateAuthorPayload_authorEdge_extensions_grafast_plan
  }
};
export const CreateAuthorPayload = new GraphQLObjectType({
  name: "CreateAuthorPayload",
  description: "The output of our create `Author` mutation.",
  extensions: {
    __proto__: null,
    grafast: {
      assertStep: assertStep
    }
  },
  fields() {
    return {
      clientMutationId: {
        description: "The exact same `clientMutationId` that was provided in the mutation input,\nunchanged and unused. May be used by a client to track mutations.",
        type: GraphQLString,
        extensions: CreateAuthorPayload_clientMutationId_extensions
      },
      author: {
        description: "The `Author` that was created by this mutation.",
        type: Author,
        extensions: CreateAuthorPayload_author_extensions
      },
      query: {
        description: "Our root query field type. Allows us to run any query from our mutation payload.",
        type: Query,
        extensions: CreateAuthorPayload_query_extensions
      },
      authorEdge: {
        description: "An edge for our `Author`. May be used by Relay 1.",
        type: AuthorEdge,
        args: {
          orderBy: {
            description: "The method to use when ordering `Author`.",
            type: new GraphQLNonNull(new GraphQLList(new GraphQLNonNull(AuthorOrderBy))),
            defaultValue: CreateAuthorPayload_authorEdge_orderBy_defaultValue
          }
        },
        extensions: CreateAuthorPayload_authorEdge_extensions
      }
    };
  }
});
function applyClientMutationIdForCreate(qb, val) {
  qb.setMeta("clientMutationId", val);
}
const CreateAuthorInput_clientMutationId_extensions = {
  __proto__: null,
  grafast: {
    apply: applyClientMutationIdForCreate
  }
};
function AuthorInput_rowId_extensions_grafast_apply(obj, val, info) {
  obj.set("id", bakedInputRuntime(info.schema, info.field.type, val));
}
const AuthorInput_rowId_extensions = {
  __proto__: null,
  grafast: {
    apply: AuthorInput_rowId_extensions_grafast_apply
  }
};
function AuthorInput_name_extensions_grafast_apply(obj, val, info) {
  obj.set("name", bakedInputRuntime(info.schema, info.field.type, val));
}
const AuthorInput_name_extensions = {
  __proto__: null,
  grafast: {
    apply: AuthorInput_name_extensions_grafast_apply
  }
};
function AuthorInput_bio_extensions_grafast_apply(obj, val, info) {
  obj.set("bio", bakedInputRuntime(info.schema, info.field.type, val));
}
const AuthorInput_bio_extensions = {
  __proto__: null,
  grafast: {
    apply: AuthorInput_bio_extensions_grafast_apply
  }
};
export const AuthorInput = new GraphQLInputObjectType({
  name: "AuthorInput",
  description: "An input for mutations affecting `Author`",
  extensions: {
    __proto__: null,
    grafast: {
      baked: createObjectAndApplyChildren
    }
  },
  isOneOf: undefined,
  fields() {
    return {
      rowId: {
        type: GraphQLInt,
        extensions: AuthorInput_rowId_extensions
      },
      name: {
        type: new GraphQLNonNull(GraphQLString),
        extensions: AuthorInput_name_extensions
      },
      bio: {
        type: GraphQLString,
        extensions: AuthorInput_bio_extensions
      }
    };
  }
});
function applyCreateFields(qb, arg) {
  if (arg != null) return qb.setBuilder();
}
const CreateAuthorInput_author_extensions = {
  __proto__: null,
  grafast: {
    apply: applyCreateFields
  }
};
export const CreateAuthorInput = new GraphQLInputObjectType({
  name: "CreateAuthorInput",
  description: "All input for the create `Author` mutation.",
  isOneOf: undefined,
  fields() {
    return {
      clientMutationId: {
        description: "An arbitrary string value with no semantic meaning. Will be included in the\npayload verbatim. May be used to track mutations by the client.",
        type: GraphQLString,
        extensions: CreateAuthorInput_clientMutationId_extensions
      },
      author: {
        description: "The `Author` to be created by this mutation.",
        type: new GraphQLNonNull(AuthorInput),
        extensions: CreateAuthorInput_author_extensions
      }
    };
  }
});
function applyInputToInsert(_, $object) {
  return $object;
}
const Mutation_createAuthor_input_extensions = {
  __proto__: null,
  grafast: {
    applyPlan: applyInputToInsert
  }
};
const Mutation_createAuthor_extensions = {
  __proto__: null,
  grafast: {
    plan(_, args) {
      const $insert = pgInsertSingle(spec_resource_authorPgResource);
      args.apply($insert);
      return object({
        result: $insert
      });
    }
  }
};
const CreatePostPayload_clientMutationId_extensions = {
  __proto__: null,
  grafast: {
    plan: getClientMutationIdForCreatePlan
  }
};
const CreatePostPayload_post_extensions = {
  __proto__: null,
  grafast: {
    plan: planCreatePayloadResult
  }
};
const CreatePostPayload_query_extensions = {
  __proto__: null,
  grafast: {
    plan: queryPlan
  }
};
const CreatePostPayload_postEdge_orderBy_defaultValue = ["PRIMARY_KEY_ASC"];
const CreatePostPayload_postEdge_extensions_grafast_plan = ($mutation, fieldArgs) => pgMutationPayloadEdge(spec_resource_postPgResource, postUniques[0].attributes, $mutation, fieldArgs);
const CreatePostPayload_postEdge_extensions = {
  __proto__: null,
  grafast: {
    plan: CreatePostPayload_postEdge_extensions_grafast_plan
  }
};
export const CreatePostPayload = new GraphQLObjectType({
  name: "CreatePostPayload",
  description: "The output of our create `Post` mutation.",
  extensions: {
    __proto__: null,
    grafast: {
      assertStep: assertStep
    }
  },
  fields() {
    return {
      clientMutationId: {
        description: "The exact same `clientMutationId` that was provided in the mutation input,\nunchanged and unused. May be used by a client to track mutations.",
        type: GraphQLString,
        extensions: CreatePostPayload_clientMutationId_extensions
      },
      post: {
        description: "The `Post` that was created by this mutation.",
        type: Post,
        extensions: CreatePostPayload_post_extensions
      },
      query: {
        description: "Our root query field type. Allows us to run any query from our mutation payload.",
        type: Query,
        extensions: CreatePostPayload_query_extensions
      },
      postEdge: {
        description: "An edge for our `Post`. May be used by Relay 1.",
        type: PostEdge,
        args: {
          orderBy: {
            description: "The method to use when ordering `Post`.",
            type: new GraphQLNonNull(new GraphQLList(new GraphQLNonNull(PostOrderBy))),
            defaultValue: CreatePostPayload_postEdge_orderBy_defaultValue
          }
        },
        extensions: CreatePostPayload_postEdge_extensions
      }
    };
  }
});
const CreatePostInput_clientMutationId_extensions = {
  __proto__: null,
  grafast: {
    apply: applyClientMutationIdForCreate
  }
};
const PostInput_rowId_extensions = {
  __proto__: null,
  grafast: {
    apply: AuthorInput_rowId_extensions_grafast_apply
  }
};
function PostInput_authorId_extensions_grafast_apply(obj, val, info) {
  obj.set("author_id", bakedInputRuntime(info.schema, info.field.type, val));
}
const PostInput_authorId_extensions = {
  __proto__: null,
  grafast: {
    apply: PostInput_authorId_extensions_grafast_apply
  }
};
function PostInput_title_extensions_grafast_apply(obj, val, info) {
  obj.set("title", bakedInputRuntime(info.schema, info.field.type, val));
}
const PostInput_title_extensions = {
  __proto__: null,
  grafast: {
    apply: PostInput_title_extensions_grafast_apply
  }
};
function PostInput_body_extensions_grafast_apply(obj, val, info) {
  obj.set("body", bakedInputRuntime(info.schema, info.field.type, val));
}
const PostInput_body_extensions = {
  __proto__: null,
  grafast: {
    apply: PostInput_body_extensions_grafast_apply
  }
};
function PostInput_createdAt_extensions_grafast_apply(obj, val, info) {
  obj.set("created_at", bakedInputRuntime(info.schema, info.field.type, val));
}
const PostInput_createdAt_extensions = {
  __proto__: null,
  grafast: {
    apply: PostInput_createdAt_extensions_grafast_apply
  }
};
export const PostInput = new GraphQLInputObjectType({
  name: "PostInput",
  description: "An input for mutations affecting `Post`",
  extensions: {
    __proto__: null,
    grafast: {
      baked: createObjectAndApplyChildren
    }
  },
  isOneOf: undefined,
  fields() {
    return {
      rowId: {
        type: GraphQLInt,
        extensions: PostInput_rowId_extensions
      },
      authorId: {
        type: new GraphQLNonNull(GraphQLInt),
        extensions: PostInput_authorId_extensions
      },
      title: {
        type: new GraphQLNonNull(GraphQLString),
        extensions: PostInput_title_extensions
      },
      body: {
        type: GraphQLString,
        extensions: PostInput_body_extensions
      },
      createdAt: {
        type: Datetime,
        extensions: PostInput_createdAt_extensions
      }
    };
  }
});
const CreatePostInput_post_extensions = {
  __proto__: null,
  grafast: {
    apply: applyCreateFields
  }
};
export const CreatePostInput = new GraphQLInputObjectType({
  name: "CreatePostInput",
  description: "All input for the create `Post` mutation.",
  isOneOf: undefined,
  fields() {
    return {
      clientMutationId: {
        description: "An arbitrary string value with no semantic meaning. Will be included in the\npayload verbatim. May be used to track mutations by the client.",
        type: GraphQLString,
        extensions: CreatePostInput_clientMutationId_extensions
      },
      post: {
        description: "The `Post` to be created by this mutation.",
        type: new GraphQLNonNull(PostInput),
        extensions: CreatePostInput_post_extensions
      }
    };
  }
});
const Mutation_createPost_input_extensions = {
  __proto__: null,
  grafast: {
    applyPlan: applyInputToInsert
  }
};
const Mutation_createPost_extensions = {
  __proto__: null,
  grafast: {
    plan(_, args) {
      const $insert = pgInsertSingle(spec_resource_postPgResource);
      args.apply($insert);
      return object({
        result: $insert
      });
    }
  }
};
const UpdateAuthorPayload_clientMutationId_extensions = {
  __proto__: null,
  grafast: {
    plan: getClientMutationIdForCreatePlan
  }
};
const UpdateAuthorPayload_author_extensions = {
  __proto__: null,
  grafast: {
    plan: planCreatePayloadResult
  }
};
const UpdateAuthorPayload_query_extensions = {
  __proto__: null,
  grafast: {
    plan: queryPlan
  }
};
const UpdateAuthorPayload_authorEdge_orderBy_defaultValue = ["PRIMARY_KEY_ASC"];
const UpdateAuthorPayload_authorEdge_extensions = {
  __proto__: null,
  grafast: {
    plan: CreateAuthorPayload_authorEdge_extensions_grafast_plan
  }
};
export const UpdateAuthorPayload = new GraphQLObjectType({
  name: "UpdateAuthorPayload",
  description: "The output of our update `Author` mutation.",
  extensions: {
    __proto__: null,
    grafast: {
      assertStep: ObjectStep
    }
  },
  fields() {
    return {
      clientMutationId: {
        description: "The exact same `clientMutationId` that was provided in the mutation input,\nunchanged and unused. May be used by a client to track mutations.",
        type: GraphQLString,
        extensions: UpdateAuthorPayload_clientMutationId_extensions
      },
      author: {
        description: "The `Author` that was updated by this mutation.",
        type: Author,
        extensions: UpdateAuthorPayload_author_extensions
      },
      query: {
        description: "Our root query field type. Allows us to run any query from our mutation payload.",
        type: Query,
        extensions: UpdateAuthorPayload_query_extensions
      },
      authorEdge: {
        description: "An edge for our `Author`. May be used by Relay 1.",
        type: AuthorEdge,
        args: {
          orderBy: {
            description: "The method to use when ordering `Author`.",
            type: new GraphQLNonNull(new GraphQLList(new GraphQLNonNull(AuthorOrderBy))),
            defaultValue: UpdateAuthorPayload_authorEdge_orderBy_defaultValue
          }
        },
        extensions: UpdateAuthorPayload_authorEdge_extensions
      }
    };
  }
});
const UpdateAuthorInput_clientMutationId_extensions = {
  __proto__: null,
  grafast: {
    apply: applyClientMutationIdForCreate
  }
};
const AuthorPatch_rowId_extensions = {
  __proto__: null,
  grafast: {
    apply: AuthorInput_rowId_extensions_grafast_apply
  }
};
const AuthorPatch_name_extensions = {
  __proto__: null,
  grafast: {
    apply: AuthorInput_name_extensions_grafast_apply
  }
};
const AuthorPatch_bio_extensions = {
  __proto__: null,
  grafast: {
    apply: AuthorInput_bio_extensions_grafast_apply
  }
};
export const AuthorPatch = new GraphQLInputObjectType({
  name: "AuthorPatch",
  description: "Represents an update to a `Author`. Fields that are set will be updated.",
  extensions: {
    __proto__: null,
    grafast: {
      baked: createObjectAndApplyChildren
    }
  },
  isOneOf: undefined,
  fields() {
    return {
      rowId: {
        type: GraphQLInt,
        extensions: AuthorPatch_rowId_extensions
      },
      name: {
        type: GraphQLString,
        extensions: AuthorPatch_name_extensions
      },
      bio: {
        type: GraphQLString,
        extensions: AuthorPatch_bio_extensions
      }
    };
  }
});
const UpdateAuthorInput_authorPatch_extensions = {
  __proto__: null,
  grafast: {
    apply: applyCreateFields
  }
};
export const UpdateAuthorInput = new GraphQLInputObjectType({
  name: "UpdateAuthorInput",
  description: "All input for the `updateAuthor` mutation.",
  isOneOf: undefined,
  fields() {
    return {
      clientMutationId: {
        description: "An arbitrary string value with no semantic meaning. Will be included in the\npayload verbatim. May be used to track mutations by the client.",
        type: GraphQLString,
        extensions: UpdateAuthorInput_clientMutationId_extensions
      },
      id: {
        description: "The globally unique `ID` which will identify a single `Author` to be updated.",
        type: new GraphQLNonNull(GraphQLID)
      },
      authorPatch: {
        description: "An object where the defined keys will be set on the `Author` being updated.",
        type: new GraphQLNonNull(AuthorPatch),
        extensions: UpdateAuthorInput_authorPatch_extensions
      }
    };
  }
});
function applyInputToUpdateOrDelete(_, $object) {
  return $object;
}
const Mutation_updateAuthor_input_extensions = {
  __proto__: null,
  grafast: {
    applyPlan: applyInputToUpdateOrDelete
  }
};
const specFromArgs_Author = args => {
  const $nodeId = args.getRaw(["input", "id"]);
  return specFromNodeId(nodeIdHandler_Author, $nodeId);
};
const Mutation_updateAuthor_extensions = {
  __proto__: null,
  grafast: {
    plan(_$root, args) {
      const $update = pgUpdateSingle(spec_resource_authorPgResource, specFromArgs_Author(args));
      args.apply($update);
      return object({
        result: $update
      });
    }
  }
};
const UpdateAuthorByRowIdInput_clientMutationId_extensions = {
  __proto__: null,
  grafast: {
    apply: applyClientMutationIdForCreate
  }
};
const UpdateAuthorByRowIdInput_authorPatch_extensions = {
  __proto__: null,
  grafast: {
    apply: applyCreateFields
  }
};
export const UpdateAuthorByRowIdInput = new GraphQLInputObjectType({
  name: "UpdateAuthorByRowIdInput",
  description: "All input for the `updateAuthorByRowId` mutation.",
  isOneOf: undefined,
  fields() {
    return {
      clientMutationId: {
        description: "An arbitrary string value with no semantic meaning. Will be included in the\npayload verbatim. May be used to track mutations by the client.",
        type: GraphQLString,
        extensions: UpdateAuthorByRowIdInput_clientMutationId_extensions
      },
      rowId: {
        type: new GraphQLNonNull(GraphQLInt)
      },
      authorPatch: {
        description: "An object where the defined keys will be set on the `Author` being updated.",
        type: new GraphQLNonNull(AuthorPatch),
        extensions: UpdateAuthorByRowIdInput_authorPatch_extensions
      }
    };
  }
});
const Mutation_updateAuthorByRowId_input_extensions = {
  __proto__: null,
  grafast: {
    applyPlan: applyInputToUpdateOrDelete
  }
};
const Mutation_updateAuthorByRowId_extensions = {
  __proto__: null,
  grafast: {
    plan(_$root, args) {
      const $update = pgUpdateSingle(spec_resource_authorPgResource, {
        id: args.getRaw(['input', "rowId"])
      });
      args.apply($update);
      return object({
        result: $update
      });
    }
  }
};
const UpdatePostPayload_clientMutationId_extensions = {
  __proto__: null,
  grafast: {
    plan: getClientMutationIdForCreatePlan
  }
};
const UpdatePostPayload_post_extensions = {
  __proto__: null,
  grafast: {
    plan: planCreatePayloadResult
  }
};
const UpdatePostPayload_query_extensions = {
  __proto__: null,
  grafast: {
    plan: queryPlan
  }
};
const UpdatePostPayload_postEdge_orderBy_defaultValue = ["PRIMARY_KEY_ASC"];
const UpdatePostPayload_postEdge_extensions = {
  __proto__: null,
  grafast: {
    plan: CreatePostPayload_postEdge_extensions_grafast_plan
  }
};
export const UpdatePostPayload = new GraphQLObjectType({
  name: "UpdatePostPayload",
  description: "The output of our update `Post` mutation.",
  extensions: {
    __proto__: null,
    grafast: {
      assertStep: ObjectStep
    }
  },
  fields() {
    return {
      clientMutationId: {
        description: "The exact same `clientMutationId` that was provided in the mutation input,\nunchanged and unused. May be used by a client to track mutations.",
        type: GraphQLString,
        extensions: UpdatePostPayload_clientMutationId_extensions
      },
      post: {
        description: "The `Post` that was updated by this mutation.",
        type: Post,
        extensions: UpdatePostPayload_post_extensions
      },
      query: {
        description: "Our root query field type. Allows us to run any query from our mutation payload.",
        type: Query,
        extensions: UpdatePostPayload_query_extensions
      },
      postEdge: {
        description: "An edge for our `Post`. May be used by Relay 1.",
        type: PostEdge,
        args: {
          orderBy: {
            description: "The method to use when ordering `Post`.",
            type: new GraphQLNonNull(new GraphQLList(new GraphQLNonNull(PostOrderBy))),
            defaultValue: UpdatePostPayload_postEdge_orderBy_defaultValue
          }
        },
        extensions: UpdatePostPayload_postEdge_extensions
      }
    };
  }
});
const UpdatePostInput_clientMutationId_extensions = {
  __proto__: null,
  grafast: {
    apply: applyClientMutationIdForCreate
  }
};
const PostPatch_rowId_extensions = {
  __proto__: null,
  grafast: {
    apply: AuthorInput_rowId_extensions_grafast_apply
  }
};
const PostPatch_authorId_extensions = {
  __proto__: null,
  grafast: {
    apply: PostInput_authorId_extensions_grafast_apply
  }
};
const PostPatch_title_extensions = {
  __proto__: null,
  grafast: {
    apply: PostInput_title_extensions_grafast_apply
  }
};
const PostPatch_body_extensions = {
  __proto__: null,
  grafast: {
    apply: PostInput_body_extensions_grafast_apply
  }
};
const PostPatch_createdAt_extensions = {
  __proto__: null,
  grafast: {
    apply: PostInput_createdAt_extensions_grafast_apply
  }
};
export const PostPatch = new GraphQLInputObjectType({
  name: "PostPatch",
  description: "Represents an update to a `Post`. Fields that are set will be updated.",
  extensions: {
    __proto__: null,
    grafast: {
      baked: createObjectAndApplyChildren
    }
  },
  isOneOf: undefined,
  fields() {
    return {
      rowId: {
        type: GraphQLInt,
        extensions: PostPatch_rowId_extensions
      },
      authorId: {
        type: GraphQLInt,
        extensions: PostPatch_authorId_extensions
      },
      title: {
        type: GraphQLString,
        extensions: PostPatch_title_extensions
      },
      body: {
        type: GraphQLString,
        extensions: PostPatch_body_extensions
      },
      createdAt: {
        type: Datetime,
        extensions: PostPatch_createdAt_extensions
      }
    };
  }
});
const UpdatePostInput_postPatch_extensions = {
  __proto__: null,
  grafast: {
    apply: applyCreateFields
  }
};
export const UpdatePostInput = new GraphQLInputObjectType({
  name: "UpdatePostInput",
  description: "All input for the `updatePost` mutation.",
  isOneOf: undefined,
  fields() {
    return {
      clientMutationId: {
        description: "An arbitrary string value with no semantic meaning. Will be included in the\npayload verbatim. May be used to track mutations by the client.",
        type: GraphQLString,
        extensions: UpdatePostInput_clientMutationId_extensions
      },
      id: {
        description: "The globally unique `ID` which will identify a single `Post` to be updated.",
        type: new GraphQLNonNull(GraphQLID)
      },
      postPatch: {
        description: "An object where the defined keys will be set on the `Post` being updated.",
        type: new GraphQLNonNull(PostPatch),
        extensions: UpdatePostInput_postPatch_extensions
      }
    };
  }
});
const Mutation_updatePost_input_extensions = {
  __proto__: null,
  grafast: {
    applyPlan: applyInputToUpdateOrDelete
  }
};
const specFromArgs_Post = args => {
  const $nodeId = args.getRaw(["input", "id"]);
  return specFromNodeId(nodeIdHandler_Post, $nodeId);
};
const Mutation_updatePost_extensions = {
  __proto__: null,
  grafast: {
    plan(_$root, args) {
      const $update = pgUpdateSingle(spec_resource_postPgResource, specFromArgs_Post(args));
      args.apply($update);
      return object({
        result: $update
      });
    }
  }
};
const UpdatePostByRowIdInput_clientMutationId_extensions = {
  __proto__: null,
  grafast: {
    apply: applyClientMutationIdForCreate
  }
};
const UpdatePostByRowIdInput_postPatch_extensions = {
  __proto__: null,
  grafast: {
    apply: applyCreateFields
  }
};
export const UpdatePostByRowIdInput = new GraphQLInputObjectType({
  name: "UpdatePostByRowIdInput",
  description: "All input for the `updatePostByRowId` mutation.",
  isOneOf: undefined,
  fields() {
    return {
      clientMutationId: {
        description: "An arbitrary string value with no semantic meaning. Will be included in the\npayload verbatim. May be used to track mutations by the client.",
        type: GraphQLString,
        extensions: UpdatePostByRowIdInput_clientMutationId_extensions
      },
      rowId: {
        type: new GraphQLNonNull(GraphQLInt)
      },
      postPatch: {
        description: "An object where the defined keys will be set on the `Post` being updated.",
        type: new GraphQLNonNull(PostPatch),
        extensions: UpdatePostByRowIdInput_postPatch_extensions
      }
    };
  }
});
const Mutation_updatePostByRowId_input_extensions = {
  __proto__: null,
  grafast: {
    applyPlan: applyInputToUpdateOrDelete
  }
};
const Mutation_updatePostByRowId_extensions = {
  __proto__: null,
  grafast: {
    plan(_$root, args) {
      const $update = pgUpdateSingle(spec_resource_postPgResource, {
        id: args.getRaw(['input', "rowId"])
      });
      args.apply($update);
      return object({
        result: $update
      });
    }
  }
};
const DeleteAuthorPayload_clientMutationId_extensions = {
  __proto__: null,
  grafast: {
    plan: getClientMutationIdForCreatePlan
  }
};
const DeleteAuthorPayload_author_extensions = {
  __proto__: null,
  grafast: {
    plan: planCreatePayloadResult
  }
};
const DeleteAuthorPayload_deletedAuthorId_extensions = {
  __proto__: null,
  grafast: {
    plan($object) {
      const $record = $object.getStepForKey("result"),
        specifier = nodeIdHandler_Author.plan($record);
      return lambda(specifier, base64JSONNodeIdCodec.encode);
    }
  }
};
const DeleteAuthorPayload_query_extensions = {
  __proto__: null,
  grafast: {
    plan: queryPlan
  }
};
const DeleteAuthorPayload_authorEdge_orderBy_defaultValue = ["PRIMARY_KEY_ASC"];
const DeleteAuthorPayload_authorEdge_extensions = {
  __proto__: null,
  grafast: {
    plan: CreateAuthorPayload_authorEdge_extensions_grafast_plan
  }
};
export const DeleteAuthorPayload = new GraphQLObjectType({
  name: "DeleteAuthorPayload",
  description: "The output of our delete `Author` mutation.",
  extensions: {
    __proto__: null,
    grafast: {
      assertStep: ObjectStep
    }
  },
  fields() {
    return {
      clientMutationId: {
        description: "The exact same `clientMutationId` that was provided in the mutation input,\nunchanged and unused. May be used by a client to track mutations.",
        type: GraphQLString,
        extensions: DeleteAuthorPayload_clientMutationId_extensions
      },
      author: {
        description: "The `Author` that was deleted by this mutation.",
        type: Author,
        extensions: DeleteAuthorPayload_author_extensions
      },
      deletedAuthorId: {
        type: GraphQLID,
        extensions: DeleteAuthorPayload_deletedAuthorId_extensions
      },
      query: {
        description: "Our root query field type. Allows us to run any query from our mutation payload.",
        type: Query,
        extensions: DeleteAuthorPayload_query_extensions
      },
      authorEdge: {
        description: "An edge for our `Author`. May be used by Relay 1.",
        type: AuthorEdge,
        args: {
          orderBy: {
            description: "The method to use when ordering `Author`.",
            type: new GraphQLNonNull(new GraphQLList(new GraphQLNonNull(AuthorOrderBy))),
            defaultValue: DeleteAuthorPayload_authorEdge_orderBy_defaultValue
          }
        },
        extensions: DeleteAuthorPayload_authorEdge_extensions
      }
    };
  }
});
const DeleteAuthorInput_clientMutationId_extensions = {
  __proto__: null,
  grafast: {
    apply: applyClientMutationIdForCreate
  }
};
export const DeleteAuthorInput = new GraphQLInputObjectType({
  name: "DeleteAuthorInput",
  description: "All input for the `deleteAuthor` mutation.",
  isOneOf: undefined,
  fields() {
    return {
      clientMutationId: {
        description: "An arbitrary string value with no semantic meaning. Will be included in the\npayload verbatim. May be used to track mutations by the client.",
        type: GraphQLString,
        extensions: DeleteAuthorInput_clientMutationId_extensions
      },
      id: {
        description: "The globally unique `ID` which will identify a single `Author` to be deleted.",
        type: new GraphQLNonNull(GraphQLID)
      }
    };
  }
});
const Mutation_deleteAuthor_input_extensions = {
  __proto__: null,
  grafast: {
    applyPlan: applyInputToUpdateOrDelete
  }
};
const Mutation_deleteAuthor_extensions = {
  __proto__: null,
  grafast: {
    plan(_$root, args) {
      const $delete = pgDeleteSingle(spec_resource_authorPgResource, specFromArgs_Author(args));
      args.apply($delete);
      return object({
        result: $delete
      });
    }
  }
};
const DeleteAuthorByRowIdInput_clientMutationId_extensions = {
  __proto__: null,
  grafast: {
    apply: applyClientMutationIdForCreate
  }
};
export const DeleteAuthorByRowIdInput = new GraphQLInputObjectType({
  name: "DeleteAuthorByRowIdInput",
  description: "All input for the `deleteAuthorByRowId` mutation.",
  isOneOf: undefined,
  fields() {
    return {
      clientMutationId: {
        description: "An arbitrary string value with no semantic meaning. Will be included in the\npayload verbatim. May be used to track mutations by the client.",
        type: GraphQLString,
        extensions: DeleteAuthorByRowIdInput_clientMutationId_extensions
      },
      rowId: {
        type: new GraphQLNonNull(GraphQLInt)
      }
    };
  }
});
const Mutation_deleteAuthorByRowId_input_extensions = {
  __proto__: null,
  grafast: {
    applyPlan: applyInputToUpdateOrDelete
  }
};
const Mutation_deleteAuthorByRowId_extensions = {
  __proto__: null,
  grafast: {
    plan(_$root, args) {
      const $delete = pgDeleteSingle(spec_resource_authorPgResource, {
        id: args.getRaw(['input', "rowId"])
      });
      args.apply($delete);
      return object({
        result: $delete
      });
    }
  }
};
const DeletePostPayload_clientMutationId_extensions = {
  __proto__: null,
  grafast: {
    plan: getClientMutationIdForCreatePlan
  }
};
const DeletePostPayload_post_extensions = {
  __proto__: null,
  grafast: {
    plan: planCreatePayloadResult
  }
};
const DeletePostPayload_deletedPostId_extensions = {
  __proto__: null,
  grafast: {
    plan($object) {
      const $record = $object.getStepForKey("result"),
        specifier = nodeIdHandler_Post.plan($record);
      return lambda(specifier, base64JSONNodeIdCodec.encode);
    }
  }
};
const DeletePostPayload_query_extensions = {
  __proto__: null,
  grafast: {
    plan: queryPlan
  }
};
const DeletePostPayload_postEdge_orderBy_defaultValue = ["PRIMARY_KEY_ASC"];
const DeletePostPayload_postEdge_extensions = {
  __proto__: null,
  grafast: {
    plan: CreatePostPayload_postEdge_extensions_grafast_plan
  }
};
export const DeletePostPayload = new GraphQLObjectType({
  name: "DeletePostPayload",
  description: "The output of our delete `Post` mutation.",
  extensions: {
    __proto__: null,
    grafast: {
      assertStep: ObjectStep
    }
  },
  fields() {
    return {
      clientMutationId: {
        description: "The exact same `clientMutationId` that was provided in the mutation input,\nunchanged and unused. May be used by a client to track mutations.",
        type: GraphQLString,
        extensions: DeletePostPayload_clientMutationId_extensions
      },
      post: {
        description: "The `Post` that was deleted by this mutation.",
        type: Post,
        extensions: DeletePostPayload_post_extensions
      },
      deletedPostId: {
        type: GraphQLID,
        extensions: DeletePostPayload_deletedPostId_extensions
      },
      query: {
        description: "Our root query field type. Allows us to run any query from our mutation payload.",
        type: Query,
        extensions: DeletePostPayload_query_extensions
      },
      postEdge: {
        description: "An edge for our `Post`. May be used by Relay 1.",
        type: PostEdge,
        args: {
          orderBy: {
            description: "The method to use when ordering `Post`.",
            type: new GraphQLNonNull(new GraphQLList(new GraphQLNonNull(PostOrderBy))),
            defaultValue: DeletePostPayload_postEdge_orderBy_defaultValue
          }
        },
        extensions: DeletePostPayload_postEdge_extensions
      }
    };
  }
});
const DeletePostInput_clientMutationId_extensions = {
  __proto__: null,
  grafast: {
    apply: applyClientMutationIdForCreate
  }
};
export const DeletePostInput = new GraphQLInputObjectType({
  name: "DeletePostInput",
  description: "All input for the `deletePost` mutation.",
  isOneOf: undefined,
  fields() {
    return {
      clientMutationId: {
        description: "An arbitrary string value with no semantic meaning. Will be included in the\npayload verbatim. May be used to track mutations by the client.",
        type: GraphQLString,
        extensions: DeletePostInput_clientMutationId_extensions
      },
      id: {
        description: "The globally unique `ID` which will identify a single `Post` to be deleted.",
        type: new GraphQLNonNull(GraphQLID)
      }
    };
  }
});
const Mutation_deletePost_input_extensions = {
  __proto__: null,
  grafast: {
    applyPlan: applyInputToUpdateOrDelete
  }
};
const Mutation_deletePost_extensions = {
  __proto__: null,
  grafast: {
    plan(_$root, args) {
      const $delete = pgDeleteSingle(spec_resource_postPgResource, specFromArgs_Post(args));
      args.apply($delete);
      return object({
        result: $delete
      });
    }
  }
};
const DeletePostByRowIdInput_clientMutationId_extensions = {
  __proto__: null,
  grafast: {
    apply: applyClientMutationIdForCreate
  }
};
export const DeletePostByRowIdInput = new GraphQLInputObjectType({
  name: "DeletePostByRowIdInput",
  description: "All input for the `deletePostByRowId` mutation.",
  isOneOf: undefined,
  fields() {
    return {
      clientMutationId: {
        description: "An arbitrary string value with no semantic meaning. Will be included in the\npayload verbatim. May be used to track mutations by the client.",
        type: GraphQLString,
        extensions: DeletePostByRowIdInput_clientMutationId_extensions
      },
      rowId: {
        type: new GraphQLNonNull(GraphQLInt)
      }
    };
  }
});
const Mutation_deletePostByRowId_input_extensions = {
  __proto__: null,
  grafast: {
    applyPlan: applyInputToUpdateOrDelete
  }
};
const Mutation_deletePostByRowId_extensions = {
  __proto__: null,
  grafast: {
    plan(_$root, args) {
      const $delete = pgDeleteSingle(spec_resource_postPgResource, {
        id: args.getRaw(['input', "rowId"])
      });
      args.apply($delete);
      return object({
        result: $delete
      });
    }
  }
};
export const Mutation = new GraphQLObjectType({
  name: "Mutation",
  description: "The root mutation type which contains root level fields which mutate data.",
  extensions: {
    __proto__: null,
    grafast: {
      assertStep: __ValueStep
    }
  },
  fields() {
    return {
      createAuthor: {
        description: "Creates a single `Author`.",
        type: CreateAuthorPayload,
        args: {
          input: {
            description: "The exclusive input argument for this mutation. An object type, make sure to see documentation for this object\u2019s fields.",
            type: new GraphQLNonNull(CreateAuthorInput),
            extensions: Mutation_createAuthor_input_extensions
          }
        },
        extensions: Mutation_createAuthor_extensions
      },
      createPost: {
        description: "Creates a single `Post`.",
        type: CreatePostPayload,
        args: {
          input: {
            description: "The exclusive input argument for this mutation. An object type, make sure to see documentation for this object\u2019s fields.",
            type: new GraphQLNonNull(CreatePostInput),
            extensions: Mutation_createPost_input_extensions
          }
        },
        extensions: Mutation_createPost_extensions
      },
      updateAuthor: {
        description: "Updates a single `Author` using its globally unique id and a patch.",
        type: UpdateAuthorPayload,
        args: {
          input: {
            description: "The exclusive input argument for this mutation. An object type, make sure to see documentation for this object\u2019s fields.",
            type: new GraphQLNonNull(UpdateAuthorInput),
            extensions: Mutation_updateAuthor_input_extensions
          }
        },
        extensions: Mutation_updateAuthor_extensions
      },
      updateAuthorByRowId: {
        description: "Updates a single `Author` using a unique key and a patch.",
        type: UpdateAuthorPayload,
        args: {
          input: {
            description: "The exclusive input argument for this mutation. An object type, make sure to see documentation for this object\u2019s fields.",
            type: new GraphQLNonNull(UpdateAuthorByRowIdInput),
            extensions: Mutation_updateAuthorByRowId_input_extensions
          }
        },
        extensions: Mutation_updateAuthorByRowId_extensions
      },
      updatePost: {
        description: "Updates a single `Post` using its globally unique id and a patch.",
        type: UpdatePostPayload,
        args: {
          input: {
            description: "The exclusive input argument for this mutation. An object type, make sure to see documentation for this object\u2019s fields.",
            type: new GraphQLNonNull(UpdatePostInput),
            extensions: Mutation_updatePost_input_extensions
          }
        },
        extensions: Mutation_updatePost_extensions
      },
      updatePostByRowId: {
        description: "Updates a single `Post` using a unique key and a patch.",
        type: UpdatePostPayload,
        args: {
          input: {
            description: "The exclusive input argument for this mutation. An object type, make sure to see documentation for this object\u2019s fields.",
            type: new GraphQLNonNull(UpdatePostByRowIdInput),
            extensions: Mutation_updatePostByRowId_input_extensions
          }
        },
        extensions: Mutation_updatePostByRowId_extensions
      },
      deleteAuthor: {
        description: "Deletes a single `Author` using its globally unique id.",
        type: DeleteAuthorPayload,
        args: {
          input: {
            description: "The exclusive input argument for this mutation. An object type, make sure to see documentation for this object\u2019s fields.",
            type: new GraphQLNonNull(DeleteAuthorInput),
            extensions: Mutation_deleteAuthor_input_extensions
          }
        },
        extensions: Mutation_deleteAuthor_extensions
      },
      deleteAuthorByRowId: {
        description: "Deletes a single `Author` using a unique key.",
        type: DeleteAuthorPayload,
        args: {
          input: {
            description: "The exclusive input argument for this mutation. An object type, make sure to see documentation for this object\u2019s fields.",
            type: new GraphQLNonNull(DeleteAuthorByRowIdInput),
            extensions: Mutation_deleteAuthorByRowId_input_extensions
          }
        },
        extensions: Mutation_deleteAuthorByRowId_extensions
      },
      deletePost: {
        description: "Deletes a single `Post` using its globally unique id.",
        type: DeletePostPayload,
        args: {
          input: {
            description: "The exclusive input argument for this mutation. An object type, make sure to see documentation for this object\u2019s fields.",
            type: new GraphQLNonNull(DeletePostInput),
            extensions: Mutation_deletePost_input_extensions
          }
        },
        extensions: Mutation_deletePost_extensions
      },
      deletePostByRowId: {
        description: "Deletes a single `Post` using a unique key.",
        type: DeletePostPayload,
        args: {
          input: {
            description: "The exclusive input argument for this mutation. An object type, make sure to see documentation for this object\u2019s fields.",
            type: new GraphQLNonNull(DeletePostByRowIdInput),
            extensions: Mutation_deletePostByRowId_input_extensions
          }
        },
        extensions: Mutation_deletePostByRowId_extensions
      }
    };
  }
});
export const schema = new GraphQLSchema({
  query: Query,
  mutation: Mutation,
  types: [Query, Node, Author, Post, Datetime, AuthorConnection, AuthorEdge, Cursor, PageInfo, AuthorCondition, AuthorOrderBy, PostConnection, PostEdge, PostCondition, PostOrderBy, Mutation, CreateAuthorPayload, CreateAuthorInput, AuthorInput, CreatePostPayload, CreatePostInput, PostInput, UpdateAuthorPayload, UpdateAuthorInput, AuthorPatch, UpdateAuthorByRowIdInput, UpdatePostPayload, UpdatePostInput, PostPatch, UpdatePostByRowIdInput, DeleteAuthorPayload, DeleteAuthorInput, DeleteAuthorByRowIdInput, DeletePostPayload, DeletePostInput, DeletePostByRowIdInput],
  enableDeferStream: true
});