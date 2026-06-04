/**
 * ApiEndpoint model - Core model representing an API endpoint
 */
import { prop, modelOptions, index } from '@typegoose/typegoose';
import { Types, Schema } from 'mongoose';

// ---- Embedded sub-schemas (must be defined before ApiEndpointClass) ----

export class TagItem {
  @prop({ required: true, trim: true })
  key!: string;

  @prop({ required: true, trim: true })
  value!: string;
}

export class ParamSchemaItem {
  @prop({ required: true, trim: true })
  name!: string;

  @prop({
    required: true,
    enum: ['string', 'number', 'integer', 'boolean', 'array', 'object', 'file'],
  })
  type!: string;

  @prop({ default: false })
  required!: boolean;

  @prop({ type: Schema.Types.Mixed })
  defaultValue?: unknown;

  @prop()
  description?: string;

  @prop({ type: Schema.Types.Mixed })
  example?: unknown;

  @prop({ type: [Schema.Types.Mixed] })
  enum?: unknown[];

  @prop({ type: [Schema.Types.Mixed], default: [] })
  children!: ParamSchemaItem[];
}

export class BodySchemaItem {
  @prop({
    required: true,
    enum: ['json', 'form-data', 'x-www-form-urlencoded', 'xml', 'raw', 'binary'],
    default: 'json',
  })
  contentType!: string;

  @prop({ type: () => [ParamSchemaItem], default: [] })
  schema!: ParamSchemaItem[];

  @prop()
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
  @prop({ default: 'application/json' })
  contentType!: string;

  @prop({ type: () => [ParamSchemaItem], default: [] })
  schema!: ParamSchemaItem[];

  @prop()
  rawExample?: string;
}

export class ResponseSchema {
  @prop({ required: true, default: 200 })
  statusCode!: number;

  @prop()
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
  @prop({ required: true, trim: true, maxlength: 200 })
  name!: string;

  @prop({ required: true, type: () => Types.ObjectId, ref: 'ProjectClass' })
  project!: Types.ObjectId;

  @prop({ required: true, type: () => Types.ObjectId, ref: 'ApiGroupClass' })
  group!: Types.ObjectId;

  @prop({
    required: true,
    enum: ['GET', 'POST', 'PUT', 'DELETE', 'PATCH', 'HEAD', 'OPTIONS', 'WS'],
  })
  method!: string;

  @prop({ required: true, trim: true })
  path!: string;

  @prop({ default: 0 })
  sort!: number;

  @prop({
    default: 'development',
    enum: ['development', 'testing', 'production', 'deprecated'],
  })
  status!: 'development' | 'testing' | 'production' | 'deprecated';

  @prop({ trim: true, maxlength: 2000 })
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

  @prop({ default: 1 })
  version!: number;

  @prop({ type: () => Types.ObjectId, ref: 'UserClass' })
  lastEditedBy?: Types.ObjectId;
}
