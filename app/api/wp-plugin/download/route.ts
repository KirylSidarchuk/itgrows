// GET — returns PHP plugin file for download
export async function GET() {
  const pluginCode = `<?php
/**
 * Plugin Name: itgrows.ai Publisher
 * Description: Allows itgrows.ai to publish SEO articles to your WordPress blog and to correct the articles it published (every correction is a normal WordPress revision you can restore)
 * Version: 2.2
 * Author: itgrows.ai
 */

if (!defined('ABSPATH')) exit;

// Generate and store site token
function itgrows_get_token() {
    $token = get_option('itgrows_site_token');
    if (!$token) {
        $token = 'igt_' . bin2hex(random_bytes(16));
        update_option('itgrows_site_token', $token);
    }
    return $token;
}

// Admin settings page
function itgrows_admin_menu() {
    add_options_page('itgrows.ai', 'itgrows.ai', 'manage_options', 'itgrows', 'itgrows_settings_page');
}
add_action('admin_menu', 'itgrows_admin_menu');

function itgrows_settings_page() {
    $token = itgrows_get_token();
    echo '<div class="wrap">';
    echo '<h1>itgrows.ai Publisher</h1>';
    echo '<p>Copy this token and paste it in your itgrows.ai dashboard:</p>';
    echo '<input type="text" value="' . esc_attr($token) . '" style="width:400px;font-family:monospace;padding:8px;" readonly onclick="this.select()" />';
    echo '<p><a href="https://www.itgrows.ai/business/dashboard/settings">Go to itgrows.ai Settings &rarr;</a></p>';
    echo '</div>';
}

// REST API endpoint for publishing and status
add_action('rest_api_init', function() {
    register_rest_route('itgrows/v1', '/publish', array(
        'methods' => 'POST',
        'callback' => 'itgrows_publish_post',
        'permission_callback' => '__return_true',
    ));
    register_rest_route('itgrows/v1', '/status', array(
        'methods'  => 'GET',
        'callback' => 'itgrows_status',
        'permission_callback' => '__return_true',
    ));
    register_rest_route('itgrows/v1', '/read', array(
        'methods'  => 'POST',
        'callback' => 'itgrows_read_post',
        'permission_callback' => '__return_true',
    ));
    register_rest_route('itgrows/v1', '/update', array(
        'methods'  => 'POST',
        'callback' => 'itgrows_update_post',
        'permission_callback' => '__return_true',
    ));
});

function itgrows_token_ok($params) {
    return isset($params['token']) && is_string($params['token']) && hash_equals(itgrows_get_token(), $params['token']);
}

// A post (never a page) by its ID or its address.
function itgrows_find_post($params) {
    $post_id = intval($params['post_id'] ?? 0);
    if (!$post_id && !empty($params['url'])) {
        $post_id = url_to_postid(esc_url_raw($params['url']));
    }
    $post = $post_id ? get_post($post_id) : null;
    return ($post && $post->post_type === 'post') ? $post : null;
}

// The current text of an article, as saved (with the site owner's own edits), so a correction starts from it.
function itgrows_read_post(WP_REST_Request $request) {
    $params = $request->get_json_params();
    if (!itgrows_token_ok($params)) {
        return new WP_Error('unauthorized', 'Invalid token', array('status' => 401));
    }
    $post = itgrows_find_post($params);
    if (!$post) {
        return new WP_Error('not_found', 'Post not found', array('status' => 404));
    }
    return array(
        'post_id'  => $post->ID,
        'title'    => $post->post_title,
        'content'  => $post->post_content,
        'excerpt'  => $post->post_excerpt,
        'status'   => $post->post_status,
        'modified' => get_post_modified_time('c', true, $post),
        'url'      => get_permalink($post),
    );
}

// Correct an article: the new text replaces the old one as a normal edit. WordPress keeps the version before it
// under Revisions, so the site owner can see every change and restore the old text with one click.
function itgrows_update_post(WP_REST_Request $request) {
    $params = $request->get_json_params();
    if (!itgrows_token_ok($params)) {
        return new WP_Error('unauthorized', 'Invalid token', array('status' => 401));
    }
    $post = itgrows_find_post($params);
    if (!$post) {
        return new WP_Error('not_found', 'Post not found', array('status' => 404));
    }
    if (empty($params['content']) || !is_string($params['content'])) {
        return new WP_Error('no_content', 'Content is required', array('status' => 400));
    }
    // Only if nobody changed the article since it was read (the owner may be editing it right now).
    if (!empty($params['expectModified']) && $params['expectModified'] !== get_post_modified_time('c', true, $post)) {
        return new WP_Error('changed', 'The article was changed since it was read', array('status' => 409));
    }
    wp_save_post_revision($post->ID);
    $data = array('ID' => $post->ID, 'post_content' => wp_kses_post($params['content']));
    if (!empty($params['title'])) {
        $data['post_title'] = sanitize_text_field($params['title']);
    }
    $meta_desc = isset($params['metaDescription']) ? sanitize_text_field($params['metaDescription']) : null;
    if ($meta_desc !== null && $meta_desc !== '') {
        $data['post_excerpt'] = $meta_desc;
    }
    $result = wp_update_post($data, true);
    if (is_wp_error($result)) {
        return new WP_Error('update_failed', $result->get_error_message(), array('status' => 500));
    }
    if ($meta_desc !== null && $meta_desc !== '') {
        update_post_meta($post->ID, '_yoast_wpseo_metadesc', $meta_desc);
        update_post_meta($post->ID, 'rank_math_description', $meta_desc);
    }
    update_post_meta($post->ID, '_itgrows_updated_at', current_time('mysql'));
    return array(
        'success'  => true,
        'post_id'  => $post->ID,
        'url'      => get_permalink($post->ID),
        'modified' => get_post_modified_time('c', true, $post->ID),
    );
}

function itgrows_status(WP_REST_Request $request) {
    $token = $request->get_param('token');
    $stored = get_option('itgrows_site_token', '');
    if (empty($stored)) {
        return new WP_Error('not_configured', 'Plugin not configured', array('status' => 400));
    }
    if (!empty($token) && $token !== $stored) {
        return new WP_Error('invalid_token', 'Invalid token', array('status' => 401));
    }
    return rest_ensure_response(array('ok' => true, 'version' => '2.2', 'features' => array('publish', 'read', 'update')));
}

function itgrows_publish_post($request) {
    $params = $request->get_json_params();
    $token = itgrows_get_token();

    if (!isset($params['token']) || $params['token'] !== $token) {
        return new WP_Error('unauthorized', 'Invalid token', array('status' => 401));
    }

    $meta_desc = sanitize_text_field($params['metaDescription'] ?? '');
    $keywords  = isset($params['keywords']) && is_array($params['keywords']) ? $params['keywords'] : [];

    $post_data = array(
        'post_title'   => sanitize_text_field($params['title'] ?? ''),
        'post_content' => wp_kses_post($params['content'] ?? ''),
        'post_excerpt' => $meta_desc,
        // Sites whose owner approves every article get it as a draft.
        'post_status'  => (($params['status'] ?? '') === 'draft') ? 'draft' : 'publish',
        'post_type'    => 'post',
    );
    if (!empty($params['slug'])) {
        $post_data['post_name'] = sanitize_title($params['slug']);
    }

    $post_id = wp_insert_post($post_data);

    if (is_wp_error($post_id)) {
        return new WP_Error('publish_failed', $post_id->get_error_message(), array('status' => 500));
    }

    // Yoast SEO meta description
    update_post_meta($post_id, '_yoast_wpseo_metadesc', $meta_desc);

    // RankMath meta description
    update_post_meta($post_id, 'rank_math_description', $meta_desc);

    // Yoast focus keyword (first keyword)
    if (!empty($keywords)) {
        update_post_meta($post_id, '_yoast_wpseo_focuskw', sanitize_text_field($keywords[0]));
    }

    // Assign tags from keywords array
    if (!empty($keywords)) {
        $tags = array_map('sanitize_text_field', $keywords);
        wp_set_post_tags($post_id, $tags, false);
    }

    // Featured image: a normal image URL (what is sent since Oct 2026) is downloaded into the media
    // library; an older inline data URL is still accepted.
    if (!empty($params['coverImageUrl'])) {
        $image_url = $params['coverImageUrl'];
        if (strpos($image_url, 'http') === 0) {
            require_once(ABSPATH . 'wp-admin/includes/media.php');
            require_once(ABSPATH . 'wp-admin/includes/file.php');
            require_once(ABSPATH . 'wp-admin/includes/image.php');
            $attach_id = media_sideload_image(esc_url_raw($image_url), $post_id, sanitize_text_field($params['title'] ?? ''), 'id');
            if (!is_wp_error($attach_id)) {
                set_post_thumbnail($post_id, $attach_id);
            }
        } elseif (strpos($image_url, 'data:image') === 0) {
            preg_match('/data:([^;]+);base64,(.+)/', $image_url, $matches);
            if (count($matches) === 3) {
                $mime_type  = $matches[1];
                $image_data = base64_decode($matches[2]);
                $ext        = $mime_type === 'image/png' ? 'png' : 'jpg';
                $filename   = 'cover-' . $post_id . '.' . $ext;
                $upload     = wp_upload_bits($filename, null, $image_data);
                if (!$upload['error']) {
                    $attachment = array(
                        'post_mime_type' => $mime_type,
                        'post_title'     => sanitize_file_name($filename),
                        'post_status'    => 'inherit',
                    );
                    $attach_id = wp_insert_attachment($attachment, $upload['file'], $post_id);
                    require_once(ABSPATH . 'wp-admin/includes/image.php');
                    $attach_data = wp_generate_attachment_metadata($attach_id, $upload['file']);
                    wp_update_attachment_metadata($attach_id, $attach_data);
                    set_post_thumbnail($post_id, $attach_id);
                }
            }
        }
    }

    return array(
        'success' => true,
        'post_id' => $post_id,
        'url'     => get_permalink($post_id),
    );
}
`

  return new Response(pluginCode, {
    headers: {
      "Content-Type": "application/octet-stream",
      "Content-Disposition": 'attachment; filename="itgrows-publisher.php"',
    },
  })
}
