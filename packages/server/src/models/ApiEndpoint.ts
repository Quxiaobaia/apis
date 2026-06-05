/**
 * ApiEndpoint model - Core model representing an API endpoint
 */
import { prop, modelOptions, index } from '@typegoose/typegoose';
import { Types, Schema } from 'mongoose';

// ---- Embedded sub-schemas (must be defined before ApiEndpointClass) ----

export class KeyValueItem {
  @prop({ type: String, required: true, default: ''  })
  name!: string;

  @prop({ type: String, default: ''  })
  value!: string;

  @prop({ type: String, default: ''  })
  example!: string;

  @prop({ type: String, default: ''  })
  desc!: string;

  @prop({ type: String, enum: ['1', '0'], default: '1'  })
  required!: string;
}

export class HeaderItem {
  @prop({ type: String, required: true, default: ''  })
  name!: string;

  @prop({ type: String, default: ''  })
  value!: string;

  @prop({ type: String, default: ''  })
  example!: string;

  @prop({ type: String, default: ''  })
  desc!: string;

  @prop({ type: String, enum: ['1', '0'], default: '1'  })
  required!: string;
}

export class FormItem {
  @prop({ type: String, required: true, default: ''  })
  name!: string;

  @prop({ type: String, enum: ['text', 'file'], default: 'text'  })
  type!: string;

  @prop({ type: String, default: ''  })
  example!: string;

  @prop({ type: String, default: ''  })
  value!: string;

  @prop({ type: String, default: ''  })
  desc!: string;

  @prop({ type: String, enum: ['1', '0'], default: '1'  })
  required!: string;
}

export class PathParamItem {
  @prop({ type: String, required: true, default: ''  })
  name!: string;

  @prop({ type: String, default: ''  })
  desc!: string;

  @prop({ type: String, default: ''  })
  example!: string;
}

export class TagItem {
  @prop({ type: String, required: true, trim: true  })
  key!: string;

  @prop({ type: String, required: true, trim: true  })
  value!: string;
}

export class ParamSchemaItem {
  @prop({ type: String, required: true, trim: true  })
  name!: string;

  @prop({ type: String, required: true,
    enum: ['string', 'number', 'integer', 'boolean', 'array', 'object', 'file'],
   })
  type!: string;

  @prop({ type: Boolean, default: false  })
  required!: boolean;

  @prop({ type: Schema.Types.Mixed })
  defaultValue?: unknown;

  @prop({ type: String })
  description?: string;

  @prop({ type: Schema.Types.Mixed })
  example?: unknown;

  @prop({ type: [Schema.Types.Mixed] })
  enum?: unknown[];

  @prop({ type: [Schema.Types.Mixed], default: [] })
  children!: ParamSchemaItem[];
}

export class BodySchemaItem {
  @prop({ type: String, required: true,
    enum: ['json', 'form-data', 'x-www-form-urlencoded', 'xml', 'raw', 'binary'],
    default: 'json',
   })
  contentType!: string;

  @prop({ type: () => [ParamSchemaItem], default: [] })
  schema!: ParamSchemaItem[];

  @prop({ type: String })
  rawExample?: string;
}

export class RequestSchema {
  @prop({ type: () => [ParamSchemaItem], default: [] })
  pathParams!: ParamSchemaItem[];

  @prop({ type: () => [ParamSchemaItem], default: [] })
  queryParams!: ParamSchemaItem[];

  @prop({ type: () => [ParamSchemaItem], default: [] })
  headers!: ParamSchemaItem[];

  @prop({ type: () => BodySchemaItem })
  body?: BodySchemaItem;
}

export class ResponseBodySchema {
  @prop({ type: String, default: 'application/json'  })
  contentType!: string;

  @prop({ type: () => [ParamSchemaItem], default: [] })
  schema!: ParamSchemaItem[];

  @prop({ type: String })
  rawExample?: string;
}

export class ResponseSchema {
  @prop({ type: Number, required: true, default: 200  })
  statusCode!: number;

  @prop({ type: String })
  description?: string;

  @prop({ type: () => [ParamSchemaItem], default: [] })
  headers?: ParamSchemaItem[];

  @prop({ _id: false, type: () => ResponseBodySchema })
  body!: ResponseBodySchema;
}

// ---- Main model class ----

@index({ project: 1, group: 1, sort: 1 })
@index({ project: 1, method: 1, path: 1 }, { unique: true })
@modelOptions({
  schemaOptions: {
    collection: 'api_endpoints',
    timestamps: true,
    _id: true,
  },
  options: {
    allowMixed: 0,
  },
})
export class ApiEndpointClass {
  @prop({ type: String, required: true, trim: true, maxlength: 200  })
  name!: string;

  @prop({ required: true, type: () => Types.ObjectId, ref: 'ProjectClass' })
  project!: Types.ObjectId;

  @prop({ required: true, type: () => Types.ObjectId, ref: 'ApiGroupClass' })
  group!: Types.ObjectId;

  @prop({ type: String, required: true,
    enum: ['GET', 'POST', 'PUT', 'DELETE', 'PATCH', 'HEAD', 'OPTIONS', 'WS'],
   })
  method!: string;

  @prop({ type: String, required: true, trim: true  })
  path!: string;

  @prop({ type: Number, default: 0  })
  sort!: number;

  @prop({ type: String, default: 'development',
    enum: ['development', 'testing', 'production', 'deprecated'],
   })
  status!: 'development' | 'testing' | 'production' | 'deprecated';

  @prop({ type: String, trim: true, maxlength: 2000  })
  description?: string;

  @prop({ type: () => [TagItem], default: [] })
  tags!: Types.Array<TagItem>;

  @prop({ _id: false, type: () => RequestSchema })
  request!: RequestSchema;

  @prop({ type: () => [ResponseSchema], default: [] })
  responses!: Types.Array<ResponseSchema>;

  @prop({ type: () => [Types.ObjectId], ref: 'SchemaClass', default: [] })
  schemas!: Types.Array<Types.ObjectId>;

  @prop({ type: () => Types.ObjectId, ref: 'MockRuleClass' })
  mockRule?: Types.ObjectId;

  @prop({ type: Number, default: 1  })
  version!: number;

  @prop({ type: () => Types.ObjectId, ref: 'UserClass' })
  lastEditedBy?: Types.ObjectId;

  // ---- YApi-style direct fields (complementary to RequestSchema/ResponseSchema) ----

  @prop({ type: String, default: ''  })
  markdown!: string;

  @prop({ type: String, enum: ['undone', 'done'],
    default: 'undone',
   })
  devStatus!: string;

  // Query parameters (YApi style, complementary to request.queryParams)
  @prop({ type: () => [KeyValueItem], default: [] })
  reqQuery!: KeyValueItem[];

  // Request headers (YApi style, complementary to request.headers)
  @prop({ type: () => [HeaderItem], default: [] })
  reqHeaders!: HeaderItem[];

  // URL path parameters (YApi style, complementary to request.pathParams)
  @prop({ type: () => [PathParamItem], default: [] })
  reqParams!: PathParamItem[];

  // Request body
  @prop({ type: String, enum: ['form', 'json', 'text', 'file', 'raw'],
    default: 'json',
   })
  reqBodyType!: string;

  @prop({ type: () => [FormItem], default: [] })
  reqBodyForm!: FormItem[];

  @prop({ type: String, default: ''  })
  reqBodyOther!: string;

  @prop({ type: Boolean, default: false  })
  reqBodyIsJsonSchema!: boolean;

  // Response
  @prop({ type: String, enum: ['json', 'text', 'xml', 'raw', 'json-schema'],
    default: 'json',
   })
  resBodyType!: string;

  @prop({ type: String, default: ''  })
  resBody!: string;

  @prop({ type: Boolean, default: false  })
  resBodyIsJsonSchema!: boolean;

  // Query path helper (YApi stores parsed path info)
  @prop({ type: Schema.Types.Mixed, default: {} })
  queryPath!: Record<string, unknown>;

  // API opened status (YApi: api_opened)
  @prop({ type: Boolean, default: false  })
  apiOpened!: boolean;

  // Custom field value (YApi extension)
  @prop({ type: String, default: ''  })
  customFieldValue!: string;

  // ---- YApi补充字段 ----
  @prop({ enum: ['static', 'var'], default: 'static', type: String })
  endpointType!: string; // YApi: type 字段（static=静态接口, var=变量接口）

  @prop({ type: String, default: ''  })
  field2!: string; // YApi 扩展字段（预留）

  @prop({ type: String, default: ''  })
  field3!: string; // YApi 扩展字段（预留）
}
