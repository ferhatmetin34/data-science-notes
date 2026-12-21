## Why this topic exists

Feeding an image to an ordinary [MLP](#mlp) works badly for two reasons:

1. **Parameter explosion:** a 224×224 color photo is $224 \times 224 \times 3 = 150{,}528$ numbers. With 1,000 neurons in the first layer, that layer alone needs **150 million** weights.
2. **It ignores position, but shouldn't:** an MLP treats every pixel as an independent feature. If it learns to recognize a cat in the top left, it has to learn again when the same cat moves to the bottom right. It also doesn't know that neighboring pixels carry meaning together.

A **Convolutional Neural Network (CNN)** solves both with two ideas:

- **Local connectivity:** each neuron looks at only a small region of the image (e.g. 3×3).
- **Weight sharing:** the same small filter is used **everywhere** in the image. An edge detector finds the same edge in the top left and in the bottom right.

> **In real life:** face unlock on your phone, searching "dog" in a photo gallery, tumor detection in medical images, factory cameras that reject defective products and pedestrian detection in self-driving cars all run on CNN-based models. The deep learning wave started in 2012 when AlexNet cut the ImageNet error rate from 26% to 15%.

## An image is a tensor of numbers

In a 64×64×3 image, 64×64 is the height and width and 3 is the color channels (RGB). Each cell is a brightness value from 0 to 255. A black-and-white image has a single channel.

```mermaid
flowchart LR
    I[Image 64×64×3] --> C1[Conv + ReLU]
    C1 --> P1[Pooling]
    P1 --> C2[Conv + ReLU]
    C2 --> P2[Pooling]
    P2 --> F[Flatten]
    F --> D[Fully connected]
    D --> S[Softmax]
```

| Concept | What it does |
|---|---|
| Convolution | Slides a small filter over the image and takes sums of products |
| Edge detection | Filters in the first layers catch edges |
| Padding | Adds pixels at the border so the size doesn't shrink and edge information is kept |
| Stride | The filter's step size; larger stride, smaller output |
| Pooling | Takes the max or average of a region, reducing the size |
| Multiple channels | A filter's depth equals the number of input channels |

## Convolution by hand

A filter (kernel) is a small weight matrix. It slides over the image; at each position it is multiplied element by element with the pixels under it and summed. The new matrix of results is called a **feature map**.

**Vertical edge filter:** the filter below gives large values where the left is bright and the right is dark.

$$\begin{bmatrix}1&0&-1\\1&0&-1\\1&0&-1\end{bmatrix}$$

**Worked example:** a 5×5 image; the left three columns are bright (10), the right two dark (0):

$$\begin{bmatrix}10&10&10&0&0\\10&10&10&0&0\\10&10&10&0&0\\10&10&10&0&0\\10&10&10&0&0\end{bmatrix}$$

- Filter at the top left (columns 1-3): each row gives $10 \cdot 1 + 10 \cdot 0 + 10 \cdot (-1) = 0$; the three rows sum to **0**. Flat region, no edge.
- One step right (columns 2-4): each row gives $10 \cdot 1 + 10 \cdot 0 + 0 \cdot (-1) = 10$; total **30**. The edge is here.
- One more step (columns 3-5): $10 - 0 = 10$ per row; total **30**.

The feature map (3×3) has every row equal to $(0,\ 30,\ 30)$: the filter marked where bright turns to dark. Rotate the filter by 90° and it finds horizontal edges.

**Important:** in a real CNN nobody chooses these 9 numbers by hand. Filters are initialized randomly and learned with [backpropagation](#backprop). Edge and color detectors appear by themselves in the first layers of trained networks.

(Technical note: unlike convolution in mathematics, "convolution" in deep learning libraries doesn't flip the filter; it is actually **cross-correlation**. Since the filters are learned, it doesn't matter.)

<!-- sim -->

## Padding, stride and output size

Output size ($n$ input, $f$ filter, $p$ padding, $s$ stride):

$$\left\lfloor\frac{n+2p-f}{s}\right\rfloor+1$$

**Example:** 64×64 input, 3×3 filter, $p=0$, $s=1$: 62×62. 2×2 pooling ($s=2$): 31×31.

- **Padding:** zeros are added at the border. With $p = (f-1)/2$ ("same" padding) the size is kept: for a 3×3 filter $p = 1$, $\lfloor(64 + 2 - 3)/1\rfloor + 1 = 64$. Without padding every layer eats pixels at the border, and corner pixels enter the computation only once.
- **Stride:** how many pixels the filter moves each time. 7×7 input, 3×3 filter, $s = 2$: $\lfloor(7 - 3)/2\rfloor + 1 = $ **3**, i.e. a 3×3 output. Stride 2 roughly halves the size.

## Pooling

Shrinks the feature map: takes a single number from each region. It has no learned parameters.

**Example:** a 4×4 feature map, 2×2 window, stride 2:

$$\begin{bmatrix}1&3&2&1\\4&6&5&0\\7&2&9&8\\1&0&3&4\end{bmatrix} \xrightarrow{\text{max}} \begin{bmatrix}6&5\\7&9\end{bmatrix} \qquad \xrightarrow{\text{average}} \begin{bmatrix}3.5&2\\2.5&6\end{bmatrix}$$

**Max pooling** asks "is the feature present in this region?"; it makes the feature's exact position matter a little less (robustness to small shifts). **Global average pooling** averages a whole channel: at the end of ResNet-50 the 7×7×2048 tensor becomes a 2,048-number vector. Using it instead of flatten + dense cuts the parameters of a 1,000-class output layer from $100{,}352 \times 1{,}000 \approx 100$ million to $2{,}048 \times 1{,}000 \approx 2$ million.

## Multiple channels and parameter count

For a color image the filter has 3 channels too: 3×3×3 = 27 weights. At each position 27 products are summed into **a single** number. With $K$ filters the output has $K$ channels; the filters of the next layer have depth $K$.

**Parameter count:** $(f\cdot f\cdot \text{channels}+1)\cdot\text{number of filters}$. 10 filters of size 3×3×3: $(27+1)\cdot10 = 280$. It doesn't change when the input grows. Feeding the same 64×64×3 input to a fully connected layer of 10 neurons would need $12{,}288 \times 10 + 10 = $ **122,890** parameters.

**The shapes of a small CNN** (28×28 black-and-white digits, MNIST):

| Layer | Output | Parameters |
|---|---|---|
| Input | 28×28×1 | 0 |
| Conv 3×3, 32 filters, $p = 1$ + ReLU | 28×28×32 | $(9 + 1) \times 32 = 320$ |
| Max pool 2×2 | 14×14×32 | 0 |
| Conv 3×3, 64 filters, $p = 1$ + ReLU | 14×14×64 | $(9 \cdot 32 + 1) \times 64 = 18{,}496$ |
| Max pool 2×2 | 7×7×64 | 0 |
| Flatten | 3,136 | 0 |
| Dense 10 + softmax | 10 | $3{,}136 \times 10 + 10 = 31{,}370$ |
| **Total** | | **50,186** |

The pattern: going deeper, the spatial size shrinks and the number of channels grows. Most parameters sit in the dense layer at the end.

## Receptive field and hierarchy

The region of the input image that a neuron "sees" is its **receptive field**. For a single 3×3 conv layer it is 3×3. Two stacked 3×3 layers see a 5×5 region, three see 7×7.

Three 3×3 layers see the same area as one 7×7 layer but are cheaper, and more flexible because of the 3 ReLUs in between. With $C$ input and output channels: $3 \times 9C^2 = 27C^2$ parameters versus $49C^2$ for a single 7×7. For $C = 64$, 110,592 versus 200,704. That is why VGG uses only 3×3 filters.

The result is a **feature hierarchy**: the first layers detect edges and colors, the middle layers textures and simple shapes (an eye, a wheel), the last layers object parts and the objects themselves.

**1×1 convolution:** looks at nothing spatially but mixes channels. 32 filters of 1×1 on a 28×28×192 tensor: output 28×28×32, parameters $192 \times 32 + 32 = 6{,}176$. Used to cut the number of channels cheaply (Inception, ResNet's bottleneck blocks).

## Classic architectures

| Model | Year | Parameters | What it brought |
|---|---|---|---|
| LeNet-5 | 1998 | ~60 thousand | The first successful CNN; handwritten digits on checks |
| AlexNet | 2012 | ~60 million | ReLU, dropout, training on GPUs; ImageNet top-5 error 15.3% |
| VGG-16 | 2014 | ~138 million | Only 3×3 filters, a regular and deep design |
| GoogLeNet (Inception) | 2014 | ~7 million | Parallel filters of different sizes, channel reduction with 1×1 |
| ResNet-50 | 2015 | ~25.6 million | Residual connections; up to 152 layers ([Normalization and residuals](#normalizasyon)) |
| MobileNet | 2017 | ~3-4 million | Depthwise separable convs; runs on a phone |
| EfficientNet | 2019 | 5-66 million | Scaling depth, width and resolution together |
| Vision Transformer (ViT) | 2020 | ~86 million (Base) | Splitting the image into 16×16 patches and feeding them to a [Transformer](#transformer) |

**Depthwise separable convolution** (MobileNet): a normal 3×3 conv from 64 to 128 channels needs $3 \cdot 3 \cdot 64 \cdot 128 = 73{,}728$ weights. First a separate 3×3 filter per channel (depthwise, $3 \cdot 3 \cdot 64 = 576$), then mixing channels with 1×1 (pointwise, $64 \cdot 128 = 8{,}192$): **8,768** in total, about **8.4 times** fewer.

## Transfer learning

The edge, texture and shape detectors in the first layers of a network trained on 1.2 million ImageNet images are useful for almost any image problem. If you have only a few thousand images, instead of training from scratch:

1. **Feature extraction:** freeze the pretrained network and train only a replaced final classification layer with your own classes.
2. **Fine-tuning:** then unfreeze the last few blocks too and train them together with a small learning rate (e.g. 10 times smaller).

With little data this is almost always far better than training from scratch. Details: [Transfer learning](#transfer).

## Beyond images

- **1D CNN:** time series, sensor data, audio waveforms, text (filters sliding over word embeddings). For example, catching short patterns in transaction sequences.
- **3D CNN:** video (time as a dimension) and volumetric medical images (MRI, CT).
- **Other image tasks:** object detection (YOLO, Faster R-CNN: box + class), segmentation (U-Net: a class for every pixel), image generation.

## Python

```python
import torch, torch.nn as nn

# Convolution by hand: vertical edge
img = torch.tensor([[10, 10, 10, 0, 0]] * 5, dtype=torch.float32).view(1, 1, 5, 5)
k = torch.tensor([[1, 0, -1]] * 3, dtype=torch.float32).view(1, 1, 3, 3)
nn.functional.conv2d(img, k)                     # every row [0, 30, 30]

# A small CNN (MNIST), 50,186 parameters in total
model = nn.Sequential(
    nn.Conv2d(1, 32, 3, padding=1), nn.ReLU(), nn.MaxPool2d(2),
    nn.Conv2d(32, 64, 3, padding=1), nn.ReLU(), nn.MaxPool2d(2),
    nn.Flatten(), nn.Linear(7 * 7 * 64, 10))
sum(p.numel() for p in model.parameters())      # 50186
model(torch.randn(8, 1, 28, 28)).shape           # (8, 10): logits, for CrossEntropyLoss

# Transfer learning: ResNet-50, 5 classes
from torchvision import models
net = models.resnet50(weights=models.ResNet50_Weights.DEFAULT)
for p in net.parameters(): p.requires_grad = False   # freeze
net.fc = nn.Linear(net.fc.in_features, 5)            # new output layer (trainable)
opt = torch.optim.AdamW(net.fc.parameters(), lr=1e-3)
# Fine-tuning stage: unfreeze the last block
for p in net.layer4.parameters(): p.requires_grad = True
opt = torch.optim.AdamW([{'params': net.layer4.parameters(), 'lr': 1e-4},
                         {'params': net.fc.parameters(), 'lr': 1e-3}])
```

When working with pretrained models, preprocess inputs the way the model was trained (same size, normalization with the same mean/std); `weights.transforms()` gives you that.

## Common mistakes

- **Writing the Linear layer after Flatten without computing the output size:** a shape mismatch error. Apply the formula layer by layer, or check `shape` with a sample tensor.
- **Different preprocessing for a pretrained model:** forgetting ImageNet normalization costs a lot of accuracy.
- **Augmentation that changes the label:** flipping digits, mirroring X-rays ([Training and regularization](#egitim)).
- **Training a large model from scratch on little data:** start with transfer learning.
- **Mixing up channel order:** PyTorch expects (N, C, H, W), TensorFlow/Keras (N, H, W, C) by default; OpenCV reads images as BGR.
- **A high learning rate when fine-tuning:** it wrecks the pretrained filters.

## Test yourself

<details><summary><b>1. 32×32 input, 5×5 filter, padding 0, stride 1. Output size? Then 2×2 max pooling?</b></summary>

$\lfloor(32 - 5)/1\rfloor + 1 = $ **28×28**. After pooling **14×14**.
</details>

<details><summary><b>2. 16 filters of size 3×3 are applied to a 3-channel input. Number of parameters and number of output channels?</b></summary>

$(3 \cdot 3 \cdot 3 + 1) \times 16 = 28 \times 16 = $ **448** parameters. The output has **16 channels** (one per filter).
</details>

<details><summary><b>3. Feature map $\begin{bmatrix}2&8\\5&1\end{bmatrix}$. What do 2×2 max pooling and average pooling give?</b></summary>

Max: **8**. Average: $(2 + 8 + 5 + 1)/4 = $ **4**.
</details>

<details><summary><b>4. What kind of edges does the filter $\begin{bmatrix}1&1&1\\0&0&0\\-1&-1&-1\end{bmatrix}$ find? What is the output on a region of uniform color?</b></summary>

**Horizontal** edges: a large positive value where bright on top turns dark below. On a flat region the top row's sum cancels the bottom row's: output **0**.
</details>

<details><summary><b>5. You have 400 labeled product photos in 4 classes. How do you start?</b></summary>

**Transfer learning:** take a network pretrained on ImageNet (ResNet, EfficientNet), freeze its body, replace the last layer with a new 4-class layer and train only that. Add strong data augmentation (cropping, flipping, color changes). If validation performance isn't good enough, fine-tune the last blocks with a small learning rate. Training a CNN from scratch on 400 images will almost certainly overfit.
</details>
