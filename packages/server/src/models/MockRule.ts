/**
 * MockRule model using Typegoose
 */
import { prop, modelOptions, index } from '@typegoose/typegoose';
import { Types, Schema as MongooseSchema } from 'mongoose';

export class MatchRuleItem {
  @prop({ type: String, required: true, trim: true  })
  field!: string;

  @prop({ type: String, required: true,
    enum: ['equals', 'contains', 'regex', 'exists'],
   })
  operator!: 'equals' | 'contains' | 'regex' | 'exists';

  @prop({ type: String, default: ''  })
  value!: string;
}

export class MatchRuleSet {
  @prop({ type: () => [MatchRuleItem], default: [] })
  headerRules!: MatchRuleItem[];

  @prop({ type: () => [MatchRuleItem], default: [] })
  queryRules!: MatchRuleItem[];

  @prop({ type: () => [MatchRuleItem], default: [] })
  bodyRules!: MatchRuleItem[];
}

export class MockResponse {
  @prop({ type: Number, default: 200  })
  statusCode!: number;

  @prop({ type: Number, default: 0  })
  delay!: number;

  @prop({ type: MongooseSchema.Types.Mixed, default: {} })
  headers!: Record<string, string>;

  @prop({ type: MongooseSchema.Types.Mixed })
  body?: unknown;

  @prop({ type: String })
  script?: string;

  @prop({ type: String })
  proxyUrl?: string;
}

@index({ endpoint: 1, priority: -1 })
@index({ project: 1, enabled: 1 })
@modelOptions({
  schemaOptions: {
    collection: 'mock_rules',
    timestamps: true,
  },
  options: {
    allowMixed: 0,
  },
})
export class MockRuleClass {
  @prop({ required: true, type: () => Types.ObjectId, ref: 'ApiEndpointClass' })
  endpoint!: Types.ObjectId;

  @prop({ required: true, type: () => Types.ObjectId, ref: 'ProjectClass' })
  project!: Types.ObjectId;

  @prop({ type: String, required: true, trim: true, maxlength: 200  })
  name!: string;

  @prop({ type: String, required: true,
    enum: ['script', 'template', 'fixed', 'proxy'],
   })
  type!: 'script' | 'template' | 'fixed' | 'proxy';

  @prop({ _id: false, type: () => MatchRuleSet })
  matchRules!: MatchRuleSet;

  @prop({ _id: false, type: () => MockResponse })
  response!: MockResponse;

  @prop({ type: Boolean, default: true  })
  enabled!: boolean;

  @prop({ type: Number, default: 0  })
  priority!: number;
}
