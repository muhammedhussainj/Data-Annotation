export const CATEGORIES = [
  'Introduction to Data Annotation',
  '2D Image Annotation',
  '3D LiDAR Annotation',
  '3D Bounding Box / Cuboid Annotation',
  'Semantic Segmentation',
  'Point Cloud Annotation',
  'Object Detection and Tracking',
  'Autonomous Vehicle Data Annotation',
  'AI and Machine Learning Data Labeling',
  'Annotation Tools and Software',
  'Quality Assurance (QA) and Quality Control (QC)',
  'Real-time Projects and Practical Experience',
  'Interview Questions and Answers',
  'Learning Resources and PDF Documents',
] as const;

export type Category = (typeof CATEGORIES)[number];

export type ContentType = 'article' | 'pdf' | 'image' | 'project';
export type PublishStatus = 'draft' | 'published';

export const ADMIN_BOOTSTRAP_EMAIL = 'mdhussain15203026@gmail.com';

// Verbatim blueprint constraints
export const LIMITS = {
  ID_MAX: 128,
  ID_PATTERN: /^[a-zA-Z0-9_-]+$/,
  SLUG_PATTERN: /^[a-z0-9-]+$/,
  EMAIL_PATTERN: /^[^@\s]+@[^@\s]+\.[^@\s]+$/,
  TITLE_MIN: 3,
  TITLE_MAX: 180,
  SUMMARY_MIN: 10,
  SUMMARY_MAX: 500,
  BODY_MAX: 60000,
  TAG_MAX_COUNT: 10,
  TAG_MAX_LEN: 60,
  GALLERY_MAX_COUNT: 12,
  URL_MAX: 1000,
  FILENAME_MAX: 255,
  AUTHOR_NAME_MAX: 100,
  READ_TIME_MIN: 1,
  READ_TIME_MAX: 120,
  CONTACT_NAME_MIN: 2,
  CONTACT_NAME_MAX: 100,
  CONTACT_SUBJECT_MIN: 3,
  CONTACT_SUBJECT_MAX: 160,
  CONTACT_MESSAGE_MIN: 10,
  CONTACT_MESSAGE_MAX: 2000,
  SETTINGS_HEADLINE_MIN: 4,
  SETTINGS_HEADLINE_MAX: 160,
  SETTINGS_SUBHEADLINE_MIN: 10,
  SETTINGS_SUBHEADLINE_MAX: 500,
  SETTINGS_BIO_MIN: 10,
  SETTINGS_BIO_MAX: 4000,
} as const;

export interface UserProfile {
  uid: string;
  displayName: string;
  email: string;
  role: 'user';
  createdAt?: unknown;
  updatedAt?: unknown;
}

export interface Article {
  id: string;
  title: string;
  slug: string;
  category: Category;
  summary: string;
  body: string;
  contentType: ContentType;
  tags: string[];
  coverImageUrl?: string;
  coverImageName?: string;
  attachmentUrl?: string;
  attachmentName?: string;
  attachmentType?: string;
  attachmentSize?: number;
  galleryUrls?: string[];
  status: PublishStatus;
  featured: boolean;
  readTimeMinutes: number;
  authorId: string;
  authorName: string;
  createdAt?: unknown;
  updatedAt?: unknown;
}

export interface ContactMessage {
  id: string;
  name: string;
  email: string;
  subject: string;
  message: string;
  status: 'new' | 'read';
  createdAt?: unknown;
}

export interface SiteSettings {
  headline: string;
  subheadline: string;
  authorName: string;
  authorRole: string;
  aboutBio: string;
  updatedAt?: unknown;
}

export interface BookmarkItem {
  articleId: string;
  title: string;
  category: string;
  createdAt?: unknown;
}

export interface UploadedFileResponse {
  url: string;
  storedName: string;
  originalName: string;
  mimeType: string;
  size: number;
  visibility: 'public' | 'members';
}

export type AppRoute =
  | 'home'
  | 'explore'
  | 'article'
  | 'signin'
  | 'signup'
  | 'forgot-password'
  | 'admin-login'
  | 'admin'
  | 'bookmarks'
  | 'about'
  | 'contact'
  | 'privacy'
  | 'terms';

export const DEFAULT_SITE_SETTINGS: SiteSettings = {
  headline: 'Precision Ground Truth for AI, LiDAR & Autonomous Systems',
  subheadline:
    'A structured knowledge base and practical portfolio covering 2D bounding boxes, 3D cuboid annotation, point cloud labeling, semantic segmentation, and rigorous QA/QC workflows.',
  authorName: 'Data Annotation Editorial',
  authorRole: 'AI/ML & Autonomous Vehicle Data Specialist',
  aboutBio:
    'This platform documents hands-on expertise across the modern data annotation pipeline—from 2D image detection and pixel-level semantic segmentation to multi-sensor 3D LiDAR point cloud labeling for autonomous vehicles.\n\nEvery article, project walkthrough, tool comparison, screenshot gallery, and downloadable PDF guide is published dynamically through the administrator workspace so learners and collaborators can reference real, up-to-date annotation standards and QA/QC practices.',
};

export const GENERATED_IMAGES = {
  hero: '/src/assets/images/hero_lidar_perception_1798034681725.jpg',
  detection2d: '/src/assets/images/card_2d_annotation_1798034681871.jpg',
  cuboid3d: '/src/assets/images/card_3d_cuboid_1798034682098.jpg',
  segmentation: '/src/assets/images/card_semantic_segmentation_1798034682482.jpg',
  sensorRig: '/src/assets/images/card_av_sensor_rig_1798034683147.jpg',
} as const;

export function formatBytes(bytes?: number): string {
  if (!bytes || bytes <= 0) return '0 B';
  if (bytes < 1024) return `${bytes} B`;
  if (bytes < 1024 * 1024) return `${(bytes / 1024).toFixed(1)} KB`;
  return `${(bytes / (1024 * 1024)).toFixed(1)} MB`;
}

export function slugify(input: string): string {
  return input
    .toLowerCase()
    .trim()
    .replace(/[^a-z0-9\s-]/g, '')
    .replace(/\s+/g, '-')
    .replace(/-+/g, '-')
    .replace(/^-|-$/g, '')
    .slice(0, 140);
}

export function formatTimestamp(value: unknown): string {
  if (!value) return '';
  let date: Date | null = null;
  if (typeof value === 'object' && value !== null && 'toDate' in value && typeof (value as { toDate: () => Date }).toDate === 'function') {
    date = (value as { toDate: () => Date }).toDate();
  } else if (value instanceof Date) {
    date = value;
  } else if (typeof value === 'string' || typeof value === 'number') {
    const parsed = new Date(value);
    if (!Number.isNaN(parsed.getTime())) date = parsed;
  }
  if (!date) return '';
  return date.toLocaleDateString('en-US', {
    year: 'numeric',
    month: 'short',
    day: 'numeric',
  });
}

export function contentTypeLabel(type: ContentType): string {
  switch (type) {
    case 'pdf':
      return 'PDF Resource';
    case 'image':
      return 'Visual Guide';
    case 'project':
      return 'Project Case Study';
    default:
      return 'Technical Article';
  }
}

export function isSafeUrl(url?: string): boolean {
  if (!url) return false;
  if (url.startsWith('/')) return true;
  try {
    const parsed = new URL(url);
    return parsed.protocol === 'https:' || parsed.protocol === 'http:';
  } catch {
    return false;
  }
}

export const STARTER_ARTICLES: Omit<Article, 'id' | 'authorId' | 'authorName' | 'createdAt' | 'updatedAt'>[] = [
  {
    title: '3D LiDAR Cuboid Annotation: Yaw, Occlusion & Point Fitting',
    slug: '3d-lidar-cuboid-annotation-guide',
    category: '3D Bounding Box / Cuboid Annotation',
    summary:
      'Step-by-step field manual for fitting tight 7-DoF bounding boxes across sparse LiDAR sweeps, aligning heading vectors, and estimating occluded object dimensions.',
    contentType: 'project',
    featured: true,
    status: 'published',
    readTimeMinutes: 8,
    tags: ['LiDAR', '3D Cuboid', 'Autonomous Vehicles', 'QA'],
    coverImageUrl: GENERATED_IMAGES.cuboid3d,
    coverImageName: 'card_3d_cuboid.jpg',
    body: `## Overview

Accurate 3D bounding box (cuboid) annotation is the foundation of modern autonomous vehicle perception. Every cuboid defines a **7-degree-of-freedom (7-DoF)** volume in world space: center coordinates \`(x, y, z)\`, dimensions \`(length, width, height)\`, and heading angle \`(yaw)\`.

## Fitting Guidelines Across Range

1. **Near-Range Objects (0–25 m)**: Snap all six faces tightly to outermost valid LiDAR return points. Verify side mirrors and protruding cargo according to ontology rules.
2. **Mid-Range Objects (25–55 m)**: Where point density drops on the rear face, maintain standard class dimensions and cross-check camera projection overlays.
3. **Distant / Sparse Targets (55 m+)**: Use multi-frame temporal accumulation to confirm velocity and orientation before locking box size.

## Heading Vector (Yaw) Verification

- Always orient the forward arrow along the direction of travel or structural front (windshield, headlights, pedestrian facing direction).
- On parked vehicles, align strictly parallel to the curb line using Bird's-Eye View (BEV) orthographic zoom.
- Never allow a 180-degree heading flip — it causes downstream trajectory prediction failures.

## Occlusion & Truncation Standards

| Attribute | Threshold | Annotation Rule |
| --- | --- | --- |
| Fully Visible | 0–15% occluded | Fit directly to sensor returns |
| Partially Occluded | 16–50% occluded | Preserve full vehicle wheelbase using prior frames |
| Heavily Occluded | 51–80% occluded | Estimate size conservatively; flag occlusion attribute |
| Unobservable | >80% occluded | Omit unless visible in camera fusion |

## Common QC Defects to Eliminate

- Floating boxes whose bottom plane fails to touch ground elevation.
- Pitch/roll tilt errors on steep road gradients.
- Inconsistent track IDs across sequential sweep frames.`,
  },
  {
    title: '2D Image Annotation Ontology for Urban Traffic Detection',
    slug: '2d-image-annotation-urban-ontology',
    category: '2D Image Annotation',
    summary:
      'Best practices for drawing pixel-tight rectangular bounding boxes around vehicles, cyclists, and vulnerable road users under dense urban traffic and glare.',
    contentType: 'article',
    featured: true,
    status: 'published',
    readTimeMinutes: 6,
    tags: ['2D Bounding Box', 'Computer Vision', 'Taxonomy'],
    coverImageUrl: GENERATED_IMAGES.detection2d,
    coverImageName: 'card_2d_annotation.jpg',
    body: `## Why Tight 2D Geometry Matters

Loose bounding boxes inject background asphalt, sky, and neighboring vehicles into region proposals—directly lowering Intersection over Union (**IoU**) scores during training and evaluation.

## Core Annotation Principles

- **Pixel-Tight Boundaries**: Box edges must touch the outermost visible pixels of the object without leaving padding gaps or clipping limbs.
- **No Imaginary Extensions**: Unless your project uses *amodal* labeling, draw only the visible portion of partially occluded objects.
- **Group vs. Individual Rules**: Label distinct cyclists and pedestrians separately whenever torso boundaries can be resolved.

## Handling Edge Cases

1. **Reflections**: Do not annotate vehicles reflected in glass storefronts or wet pavement.
2. **Cyclist vs. Rider**: Confirm whether the dataset ontology separates \`bicycle\` and \`person\` or merges them into a unified \`cyclist\` class.
3. **Distant Traffic**: Stop annotating once target height drops below the project minimum pixel height threshold (commonly \`12 px\` or \`15 px\`).

## Quality Target Checklist

- Minimum IoU agreement of **0.90+** against golden benchmark frames.
- Zero missing high-priority classes (pedestrians, emergency vehicles, school zones).
- Accurate secondary attributes: \`occluded\`, \`truncated\`, and \`moving\`.`,
  },
  {
    title: 'Semantic Segmentation: Pixel-Level Roadway Class Design',
    slug: 'semantic-segmentation-roadway-classes',
    category: 'Semantic Segmentation',
    summary:
      'Structuring mutually exclusive polygon and brush masks for drivable surfaces, curbs, vegetation, sidewalks, and dynamic traffic agents.',
    contentType: 'image',
    featured: true,
    status: 'published',
    readTimeMinutes: 7,
    tags: ['Segmentation', 'Polygons', 'Masks', 'Cityscapes'],
    coverImageUrl: GENERATED_IMAGES.segmentation,
    coverImageName: 'card_semantic_segmentation.jpg',
    body: `## What Separates Semantic from Instance Segmentation

- **Semantic Segmentation** assigns every pixel a class label (e.g., all cars share class \`vehicle\`).
- **Instance Segmentation** distinguishes each individual object within the same class (\`car_01\`, \`car_02\`).
- **Panoptic Segmentation** unifies *stuff* (sky, road, vegetation) with countable *things* (cars, pedestrians, poles).

## Layering Order & Zero-Gap Rule

Always stack layers from background to foreground so zero unlabeled boundary gaps appear between adjacent classes:

1. Sky and background terrain
2. Buildings, fences, and fixed structures
3. Sidewalks, curbs, and drivable asphalt
4. Lane markings, crosswalks, and road signs
5. Trees, overhead wires, and light poles
6. Dynamic vehicles, cyclists, and pedestrians

## Boundary Precision

- Zoom to **200–400%** around thin vertical structures such as signposts, traffic lights, and pedestrian legs.
- Ensure road/sidewalk boundaries follow the exact vertical curb face rather than drifting onto shadows.`,
  },
  {
    title: 'Multi-Sensor Calibration & Autonomous Vehicle Data Pipelines',
    slug: 'multi-sensor-av-data-pipelines',
    category: 'Autonomous Vehicle Data Annotation',
    summary:
      'How LiDAR, surround cameras, and radar streams synchronize into unified annotation sequences for end-to-end autonomous driving datasets.',
    contentType: 'project',
    featured: false,
    status: 'published',
    readTimeMinutes: 9,
    tags: ['Sensor Fusion', 'Calibration', 'ADAS', 'LiDAR'],
    coverImageUrl: GENERATED_IMAGES.sensorRig,
    coverImageName: 'card_av_sensor_rig.jpg',
    body: `## The Multi-Sensor Perception Stack

Modern test fleets capture synchronized streams across spinning rooftop LiDAR, surround-view RGB cameras, millimeter-wave radar, and GNSS/IMU odometry.

## Extrinsic vs. Intrinsic Calibration

- **Intrinsic parameters** model each camera lens (focal length, principal point, distortion coefficients).
- **Extrinsic parameters** define the rigid transformation matrix \`[R | t]\` mapping 3D LiDAR coordinates onto each 2D camera image plane.

## Detecting Calibration Drift During Labeling

When projected 3D cuboids consistently shift left/right or vertically across multiple static objects (poles, parked cars, curbs), **pause labeling immediately** and escalate the sequence to data operations rather than distorting boxes to compensate.`,
  },
  {
    title: 'Quality Assurance (QA) & Quality Control (QC) Metrics Framework',
    slug: 'qa-qc-metrics-framework',
    category: 'Quality Assurance (QA) and Quality Control (QC)',
    summary:
      'Measuring annotation reliability using IoU, mAP, inter-annotator agreement, golden sets, and structured root-cause feedback loops.',
    contentType: 'article',
    featured: false,
    status: 'published',
    readTimeMinutes: 6,
    tags: ['QA', 'QC', 'IoU', 'Cohen Kappa', 'Workflow'],
    coverImageUrl: GENERATED_IMAGES.hero,
    coverImageName: 'hero_lidar_perception.jpg',
    body: `## Multi-Tier Quality Workflow

A production-grade annotation pipeline separates execution from verification:

1. **Tier 1 — Annotation**: Initial labeling against written ontology guidelines.
2. **Tier 2 — Peer Review / QC**: Independent reviewer checks geometry, class accuracy, attributes, and tracking continuity.
3. **Tier 3 — Golden Audit**: Automated comparison against hidden expert-verified benchmark frames.

## Core Quality Metrics

- **Intersection over Union (IoU)**: Overlap ratio between predicted/annotated box and ground truth.
- **Precision & Recall**: Tracks false positives (hallucinated boxes) versus false negatives (missed objects).
- **Class Confusion Matrix**: Reveals systematic guideline ambiguities (e.g., \`van\` vs. \`SUV\`).

## Running Effective Calibration Sessions

Hold weekly 20-minute edge-case calibrations with annotators and QA leads to resolve ambiguous scenarios before updating the written specification version.`,
  },
  {
    title: 'Top Data Annotation Interview Questions & Practical Answers',
    slug: 'data-annotation-interview-questions-answers',
    category: 'Interview Questions and Answers',
    summary:
      'Curated technical interview preparation covering 2D/3D labeling concepts, LiDAR point clouds, occlusion handling, QA metrics, and scenario reasoning.',
    contentType: 'article',
    featured: false,
    status: 'published',
    readTimeMinutes: 10,
    tags: ['Interview', 'Career', 'LiDAR', 'QA/QC'],
    body: `## 1. What is the difference between 2D bounding boxes and 3D cuboids?

A 2D bounding box captures pixel coordinates \`(x_min, y_min, x_max, y_max)\` in an image plane without depth. A 3D cuboid captures world-space volume \`(x, y, z, length, width, height, yaw)\` in point clouds, enabling distance, velocity, and collision estimation.

## 2. How do you handle heavy occlusion in sequential LiDAR frames?

Inspect previous and subsequent frames inside the track sequence. Use known object kinematics and constant dimensions to keep the cuboid tightly aligned even when only a small fraction of points appear in the current sweep, and tag the occlusion attribute accurately.

## 3. What is Intersection over Union (IoU)?

IoU divides the **Area of Overlap** by the **Area of Union** between two bounding boxes or masks. A score of \`1.0\` indicates exact match; production QA benchmarks commonly require \`>= 0.85\` to \`0.95\` depending on class size.

## 4. Which annotation tools have you worked with?

Common industry tools include CVAT, Labelbox, Scale Rapid/Nucleus, Supervisely, Label Studio, Segments.ai, and proprietary LiDAR webGL workbenches supporting synchronized camera projection and BEV editing.

## 5. How do you respond when a guideline contradicts real-world imagery?

Never guess silently across hundreds of frames. Document the exact frame IDs, capture clear screenshots, apply the safest provisional interpretation if instructed, and raise a formal clarification ticket so the entire team stays consistent.`,
  },
];
