import matplotlib.pyplot as plt
import matplotlib.patches as patches
import matplotlib.patheffects as pe
import numpy as np

def draw_logo(ax, scale=100.0):
    """
    Draws a 3D-styled, Bangladesh-themed geometric logo.
    Layout mathematically recalculated to guarantee no overlapping elements.
    """
    # Bangladesh Flag Official Colors
    BD_GREEN = '#006a4e'
    BD_RED = '#f42a41'
    
    # ---------------------------------------------------------
    # 3D Path Effects Setup
    # ---------------------------------------------------------
    shadow_patch = [
        pe.SimplePatchShadow(offset=(4, -4), shadow_rgbFace='black', alpha=0.6),
        pe.Stroke(linewidth=2.5, foreground='black'), 
        pe.Normal()
    ]
    
    boundary_3d = [
        pe.SimpleLineShadow(offset=(6, -6), shadow_color='black', alpha=0.7),
        pe.Stroke(linewidth=14, foreground='#7a1521'), # Dark red extrusion base
        pe.Stroke(linewidth=10, foreground=BD_RED),    # Main red line
        pe.Stroke(linewidth=3, foreground='#ff9ea8'),  # Highlight
        pe.Normal()
    ]
    
    line_3d = [
        pe.SimpleLineShadow(offset=(3, -3), shadow_color='black', alpha=0.6),
        pe.Stroke(linewidth=7, foreground='#003325'), 
        pe.Stroke(linewidth=4, foreground=BD_GREEN),
        pe.Normal()
    ]

    # ---------------------------------------------------------
    # 1. Central Element: Rounded Bangladesh Flag
    # ---------------------------------------------------------
    # Size set perfectly so corners don't touch the circle
    flag_size = 0.70 * scale
    
    # Smooth corner square background using FancyBboxPatch
    rounding = 0.12 * flag_size
    square = patches.FancyBboxPatch((-flag_size/2, -flag_size/2), flag_size, flag_size, 
                                    boxstyle=f"round,pad=0,rounding_size={rounding}",
                                    fill=True, facecolor=BD_GREEN, edgecolor='#00402f', lw=1.5,
                                    path_effects=shadow_patch, zorder=10)
    ax.add_patch(square)
    
    # Red Circle (Center of the flag)
    red_radius = flag_size * 0.35
    circle = patches.Circle((0, 0), red_radius, fill=True, facecolor=BD_RED, edgecolor='#7a1521', lw=1.5,
                            path_effects=[pe.SimplePatchShadow(offset=(2, -2), shadow_rgbFace='black', alpha=0.5), pe.Normal()], 
                            zorder=11)
    ax.add_patch(circle)

    # ---------------------------------------------------------
    # 2. Inner Decorative Themes (Circle & Triangles)
    # ---------------------------------------------------------
    # Set to r=60 (Leaves ~10.5 unit gap from the flag corners)
    inner_circle_radius = 0.60 * scale
    frame_circle = patches.Circle((0, 0), inner_circle_radius, fill=False, edgecolor=BD_GREEN, lw=4,
                                  path_effects=line_3d, zorder=5)
    ax.add_patch(frame_circle)

    # Radial Triangles
    # Tip starts at r=64 (Guarantees 4 unit gap from the green circle)
    triangle_offset = 0.64 * scale
    triangle_height = 0.36 * scale
    triangle_width = 0.45 * scale
    # This means the flat base of the triangle ends exactly at r = 100 (64 + 36)

    def draw_inward_triangle(pos_x, pos_y, angle, ax):
        p1 = np.array([pos_x, pos_y]) 
        p2 = p1 + np.array([np.cos(angle - np.pi/2)*triangle_width/2 + np.cos(angle)*triangle_height, 
                            np.sin(angle - np.pi/2)*triangle_width/2 + np.sin(angle)*triangle_height])
        p3 = p1 + np.array([np.cos(angle + np.pi/2)*triangle_width/2 + np.cos(angle)*triangle_height, 
                            np.sin(angle + np.pi/2)*triangle_width/2 + np.sin(angle)*triangle_height])
        
        poly = patches.Polygon([p1, p2, p3], fill=True, facecolor=BD_GREEN, edgecolor=BD_RED, lw=2.5, 
                               path_effects=[
                                   pe.SimplePatchShadow(offset=(3, -3), shadow_rgbFace='black', alpha=0.6),
                                   pe.Stroke(linewidth=5, foreground='#7a1521'), 
                                   pe.Normal()
                               ], zorder=6)
        ax.add_patch(poly)

    draw_inward_triangle(0, triangle_offset, np.pi/2, ax)   # North
    draw_inward_triangle(0, -triangle_offset, -np.pi/2, ax) # South
    draw_inward_triangle(triangle_offset, 0, 0, ax)         # East
    draw_inward_triangle(-triangle_offset, 0, np.pi, ax)    # West

    # ---------------------------------------------------------
    # 3. Outer Flared Boundary (The Red Edge)
    # ---------------------------------------------------------
    def generate_flared_boundary(r_base):
        pts = []
        angles = np.linspace(0, 2 * np.pi, 500)
        for a in angles:
            flare_multiplier = 1 + 0.5 * (np.sin(2 * a) ** 2)
            # Adjusted pinch so the "dip" safely clears the green circle
            pinch_multiplier = 1 - 0.55 * (np.sin(2 * a) ** 10)
            r = r_base * flare_multiplier * pinch_multiplier
            pts.append((r * np.cos(a), r * np.sin(a)))
        return pts

    # Base radius set to r=115. 
    # Since triangle bases end at r=100, this mathematically guarantees a 15-unit gap!
    boundary_pts = generate_flared_boundary(1.15 * scale)
    
    boundary = patches.Polygon(boundary_pts, closed=True, fill=False, edgecolor=BD_RED, lw=10,
                               path_effects=boundary_3d, zorder=7)
    ax.add_patch(boundary)
    
    # Calculate bounds of the main boundary path
    max_x = max(abs(p[0]) for p in boundary_pts)
    max_y = max(abs(p[1]) for p in boundary_pts)
    
    return max_x, max_y

# =========================================================
# Canvas Setup and Execution (1024 x 1024 resolution)
# =========================================================
fig, ax = plt.subplots(figsize=(10.24, 10.24), dpi=100)

# Fully transparent background (Great for both light and dark modes)
fig.patch.set_facecolor('none')
ax.set_facecolor('none')

# Force plot to borders
fig.subplots_adjust(left=0, right=1, bottom=0, top=1)
ax.set_aspect('equal')
ax.axis('off')

logo_scale = 100.0
max_x, max_y = draw_logo(ax, scale=logo_scale)

# ---------------------------------------------------------
# Dynamic Edge-Touching Logic with 5px Gap
# ---------------------------------------------------------
# 1. Stroke Padding: The main outer red line is 10 points thick (5 pts radius on outside)
pad_stroke_pts = 10 / 2.0
pad_stroke_inches = pad_stroke_pts / 72.0 

# 2. Pixel Margin: Exactly 5px margin added to all sides
pad_pixel_inches = 5 / 72.0 

# Combine and convert to coordinate space
total_pad_inches = pad_stroke_inches + pad_pixel_inches

data_per_inch_x = (2 * max_x) / 10.24
pad_x = total_pad_inches * data_per_inch_x

data_per_inch_y = (2 * max_y) / 10.24
pad_y = total_pad_inches * data_per_inch_y

# Set limits ensuring the artwork stretches maximally but halts precisely 5px from the edge
ax.set_xlim(-max_x - pad_x, max_x + pad_x)
ax.set_ylim(-max_y - pad_y, max_y + pad_y)

plt.show()